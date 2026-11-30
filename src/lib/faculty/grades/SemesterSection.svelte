<script lang="ts">
	import type { CourseClassType } from '$src/lib/faculty/types/courseType';
	import AppCard from '$common/AppCard.svelte';
	import * as allIonicIcons from 'ionicons/icons';
	import { people } from 'ionicons/icons';
	import Course from '$src/routes/pages/faculty/grades/course/CoursePage.svelte';
	import CourseRow from '$src/lib/faculty/grades/CourseRow.svelte';
	import { navController } from '$common/stackedNav';
	import { getSemester } from '$src/lib/faculty/grades/helpers';
	import { t, getLocale } from '$methods/i18n';

	export let courses: CourseClassType[] = [];
	export let semesterId: string;
	export let openAccordeon: boolean;

	let childrenOpen: boolean[] = [];
	/* let studentsPerSemester: number = 0; */

	function toggleChildren(index: number) {
		childrenOpen[index] = !childrenOpen[index];
	}

	//Έχω αφαιρέση όλα τα child/parentCourses, γενικότερα αυτή τη λογική. 
	function navigateToCourse(course: CourseClassType) {
		/* if (!(course.childCourses && course.childCourses.length > 0)) */
		navController.push(Course, { courseID: course.id });
	}

	function getStudentsPerSemester(){
		let sum = 0;
		for(let i=0; i< courses.length; i++){
			sum += courses[i].numberOfStudents ?? 0;
		}
		return sum;
	}


</script>

<span class="scroll" id={semesterId} />

<div class="container">
	{#if courses.length > 0}
		
		<ion-accordion-group value={openAccordeon ? 'semester' : undefined}>
			<ion-accordion value="semester">
				<ion-item slot="header" color="light">

					<ion-label class="title">
						<b>{courses[0].year?.name} · {getSemester(courses[0].period, getLocale())}</b>
					</ion-label>

					<ion-chip color="primary" class="pupilsIndicator">
						<ion-icon icon = {people}></ion-icon>
						<ion-text class = "studentsTotal">{getStudentsPerSemester()}</ion-text>
					</ion-chip>
				
				</ion-item>
				
				<div slot="content">
					{#each courses as course, index}
						<AppCard id={index} on:Click={() => navigateToCourse(course)} padding>
							<!-- Card content for course -->
								<!-- svelte-ignore a11y-no-static-element-interactions -->
								<!-- svelte-ignore a11y-click-events-have-key-events -->
							<ion-item
								on:click={() => navigateToCourse(course)}
								lines="none"
								class="ion-no-padding"
							>
								<CourseRow {course} />
							</ion-item>

						</AppCard>
					{/each}

				</div>


			</ion-accordion>
		</ion-accordion-group>
	{/if}
</div>

<style>
	.container{
		padding: 8px;
		/* background-color: red; */
	}

	/* ion-item[slot="header"]{
		border-radius: 1rem;
	} */

	ion-accordion {
		background: none;
	}
	ion-accordion-group {
		background: none;
	}

	.title {
		font-size: 1.25rem;
	}

	.scroll {
		scroll-margin-top: 8.2rem;
		display: block;
		height: 1rem;
	}

	.semester {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: 0.5rem !important;
	}

	.pupilsIndicator{
		font-size: 16px;
		pointer-events: none;
	}

	.pupilsIndicator ion-icon {
		font-size: 16px;
	}

</style>
