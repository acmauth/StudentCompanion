<script lang="ts">
    import ErrorLandingCard from '$common/ErrorLandingCard.svelte';
    import { coursesPerSemester } from '$src/lib/faculty/grades/coursesPerSemester';
    import GradesSkeleton from '$src/lib/faculty/grades/GradesSkeleton.svelte';
    import { neoUniversisGet } from '$services/dataService';
    import type { CourseClassType } from '$src/lib/faculty/types/courseType';
    /* import AppCard from '$common/AppCard.svelte'; */
    import { flipped } from '$src/lib/faculty/grades/helpers';
    import { onMount } from 'svelte';
    import Fuse from 'fuse.js';
	import { t } from '$methods/i18n';
    import type { Registration, SemesterGroup } from '$src/lib/faculty/types/grades';   
    import SemesterSection from '$src/lib/faculty/grades/SemesterSection.svelte';
    import SemesterChips from '$src/lib/faculty/grades/SemesterChips.svelte';
	import { fileTray, fileTrayFull, people } from 'ionicons/icons';
	import CardIndicator from '$src/lib/faculty/common/CardIndicator.svelte';


    onMount(async () => {
		// Making sure the flipper is not flipped when the page is loaded
		// This is because the flipper maintains it's state when loaded, even when the flipper component is in an invalid state
		// Due to the following components not having loaded fully yet. So with the onMount we can reset the state.
		// Note for future reference: If we want it to retain it's flipped state, we can do a dual assignment to trigger the store update.
		// So setting it to ~flipped and then flipped again, will trigger the store update.
		$flipped = false;
	});

    const fuseOptions = {
		keys: ['course', 'title'],
		threshold: 0.3
	};

    let semesterGroups: SemesterGroup[] = [];
    let filteredSubjects: SemesterGroup[] = [];
    let searchQuery = '';
    let numberOfCurrentCourses = 0;
	let numberOfAllCourses = 0;
    let coursesBySemester: { [key: string]: CourseClassType[] } = {};
    let currentClassesJSON: CourseClassType[] = [];
	let allClassesJSON: CourseClassType[] = [];

    // Search
    function handleChange(event: { target: { value: string | null | undefined } }) {
		searchQuery = event.target.value ?? '';
	}

    // Flipper toggle
	function flip() {
		$flipped = !$flipped;
	}


    async function getCourses(courses: CourseClassType[]){
        coursesBySemester = await coursesPerSemester(courses);
		//numberOfCurrentCourses = courses.length;
	}


    async function gatherCourses(currentClassesJSON: CourseClassType[]){
		const courses = await coursesPerSemester(currentClassesJSON);
		coursesBySemester = courses;
		const semesters: SemesterGroup[] = Object.keys(coursesBySemester).map((key) => {
			return {
				semesterId: key,
				courses: coursesBySemester[key]
			};
		});

		semesters.sort((a, b) => Number(a.semesterId) - Number(b.semesterId));

		semesterGroups = semesters;
	}

	async function gatherData() {
		console.log("Gathering data from GradesPage2.svelte");
		const currentClassesJSON: CourseClassType[] = (await neoUniversisGet('instructors/me/currentclasses?$top=-1', { lifetime: 1200 })).value;
		const allClassesJSON = (await neoUniversisGet('instructors/me/classes?$top=-1', { lifetime: 1200 })).value;
		
		console.log(
  		[...new Set(allClassesJSON.map(c => `${c.year?.id}-${c.period}`))]
		);
		//console.log(JSON.stringify(currentClassesJSON[0], null, 2));

		numberOfCurrentCourses = currentClassesJSON.length;
		numberOfAllCourses = allClassesJSON.length - currentClassesJSON.length;
		coursesBySemester = await coursesPerSemester(allClassesJSON);

		const semesters: SemesterGroup[] = Object.keys(coursesBySemester).map((key) => ({
			semesterId: key,
			courses: coursesBySemester[key]
		}));
		
		/* 
		const test = (await neoUniversisGet('instructors/me/classes?$expand=students'
					, { lifetime: 1200 })).value;
		console.log(test); */

		semesters.sort((a, b) => {
			const yearDiff = (b.courses[0].year.id) - (a.courses[0].year.id);
			if (yearDiff !== 0) return yearDiff;
			return (b.courses[0].period) - (a.courses[0].period);
		});
		
		coursesBySemester = Object.fromEntries(semesters.map((s) => [s.semesterId, s.courses]));

		semesterGroups = semesters;
	}



    // Filter the results based on the searchQuery
	$: {
		if (searchQuery.length === 0) {
			filteredSubjects = semesterGroups;
		} else {
			const allCourses = semesterGroups.reduce<CourseClassType[]>((acc, curr) => acc.concat(curr.courses), []);
			const fuse = new Fuse(allCourses, fuseOptions);
			const searchResults = fuse.search(searchQuery);

			filteredSubjects = semesterGroups.map((semester) => {
				return {
					...semester,
					courses: searchResults
						.filter((result) =>
							semester.courses.some((course) => course.id === result.item.id)
						)
						.map((result) => result.item)
				};
			});
		}
	}

</script>





<!-- Show skeleton while loading -->
<ion-page>
	<ion-content fullscreen={true}>
		<ion-header collapse="condense" mode="ios">
			<ion-toolbar mode="md">
				<ion-title class="ion-padding-vertical" size="large">{$t('progress.title')}</ion-title>
				
				<ion-searchbar
					debounce={500}
					on:ionInput={handleChange}
					inputmode="text"
					show-clear-button="always"
					placeholder={$t('progress.search')}
				></ion-searchbar>

				{#if Object.entries(coursesBySemester).length > 0}
					<SemesterChips {coursesBySemester} />
				{/if}

			</ion-toolbar>
		</ion-header>

		{#await gatherData()}
			<ion-progress-bar type="indeterminate" />
			<GradesSkeleton /> 
		{:then}
			<!-- Show content after loading is completed -->

			{#if !searchQuery.length}	
				
				<div style="display: flex; flex-direction:row; justify-content:space-around;">
					<ion-card>
						<ion-card-header>
							<ion-card-title class="students">
								<CardIndicator icon={fileTray} rightValue={numberOfCurrentCourses.toString()} rightDesc={$t('faculty.progress.current_courses')} />
							</ion-card-title>
						</ion-card-header>
					</ion-card>

					<ion-card>
						<ion-card-header>
							<ion-card-title class="students">
								<CardIndicator icon={fileTrayFull} rightValue={numberOfAllCourses.toString()} rightDesc={$t('faculty.progress.past_courses')} />
							</ion-card-title>
						</ion-card-header>
					</ion-card>

				</div>
				
			{/if}
			{#each filteredSubjects as semester, i (semester.semesterId)}

				{#if semester.courses.length > 0}
					<SemesterSection
						semesterId={semester.semesterId} 
						courses={semester.courses}
						openAccordeon={i < 2}
					/>
				{/if}
			{/each}
		{:catch error}
			<ErrorLandingCard errorMsg={error.message} />
		{/await}
	</ion-content>
</ion-page>


<!-- 	
<style>

	.students{
		font-size: 1.2rem;
		font-weight: bold;
		/* opacity:0.85; */
	}

</style> -->