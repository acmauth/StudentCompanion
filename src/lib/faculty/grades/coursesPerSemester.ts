import { neoUniversisGet } from '$services/dataService';
import type {CourseClassType} from '$src/lib/faculty/types/courseType';




function groupKey(course: CourseClassType): string {
	const yearId = course.year.id;
	const period = course.period;
	return `${yearId}-${period}`;
}


// returns the courses for each semester
export async function coursesPerSemester(subjectsJSON: CourseClassType[] | null | undefined = null): Promise<{ [key: string]: CourseClassType[] }> {

	let subjects: CourseClassType[];
	let courseBySemester: { [key: string]: CourseClassType[] } = {};

	if (subjectsJSON) {
		subjects = subjectsJSON;
	}
	 
	else {
		subjects = (await neoUniversisGet('instructors/me/classes?$top=-1',{lifetime: 600})).value;
	}


	for (const course of subjects) {
		const key = groupKey(course);
		if (!courseBySemester[key]) {
				courseBySemester[key] = [];
		}
		courseBySemester[key].push(course);
		
	}

	
	return courseBySemester;

};