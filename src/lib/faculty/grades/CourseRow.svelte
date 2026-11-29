<script lang="ts">
	import { t } from '$methods/i18n';
	import type { CourseClassType } from '$src/lib/faculty/types/courseType';
	import { people } from 'ionicons/icons';

	export let course: CourseClassType;
	
</script>


<div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">

	<ion-label class="ion-text-wrap courseTitle">{course.title}</ion-label>

	<div style="display: flex; align-items: center; gap: 4px; color:rgb(0, 73, 146);">
   		<ion-icon icon={people}></ion-icon>
  		<ion-text class="studentsTotal">{course.numberOfStudents}</ion-text>
	</div>

</div>




<style>
	.containerFlex {
		display: flex;
		align-items: center; 
		justify-content: space-between; 
		width: 100%;
		/* display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: flex-start;
		min-width: 100%;
		padding: 0.5rem; */
	}

	.titlesFlex {
		display: flex;
		flex-direction: row;
		justify-content: flex-start;
		align-items: start;
	}

	.courseTitle {
		font-size: 1rem;
		margin-right: 0.5rem;
	}

	.examPeriod {
		font-size: 0.8rem;
		color: grey;
	}
	
</style>
