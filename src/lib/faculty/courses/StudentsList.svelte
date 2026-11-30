<script lang="ts">
    import SubPageHeader from "$common/SubPageHeader.svelte";
	import { t } from "$methods/i18n";
	import type { ProfessorClassStudent, student } from "$src/lib/faculty/courses/student";

    export let title : string;
    export let numberOfStudents: number; //number of students enrolled for the course
    export let maxNumberOfStudents : number; 
    export let students : ProfessorClassStudent[]; 

    let SemesterStudents : Map<number,Array<ProfessorClassStudent>> = new Map<number,Array<ProfessorClassStudent>>();

    async function sortStudentsIntoSemesters() {
        for (const student of students) {
            if (student.student.semester>0) {
                const i = student.student.semester; //semester -> index
                if (!SemesterStudents.has(i)) { //if the Map doesn't contain that semester as a key
                    SemesterStudents.set(i,new Array<ProfessorClassStudent>); //create a new empty array for that semester
                }
                SemesterStudents.get(i)!.push(student); //!.push "promises" that the value isn't null (student) and inserts it into the list
            }
        }
    }
</script>

<ion-content fullscreen>
    <SubPageHeader title={title} subtitle={$t('faculty.studentsList.amount') + numberOfStudents.toString()}  stackedNav/>
    {#if !maxNumberOfStudents} 
        <!--show gauge w numberOfStudents as current progress to maxNumberOfStudents max progression-->        
    {/if}
    {#await sortStudentsIntoSemesters()}
        <loadingController/>
    {:then}
        <ion-accordion-group>
            {#each [...SemesterStudents].sort(([a], [b]) => a - b) as [semester,students] }
            <ion-card>
                <ion-accordion>
                    <ion-item slot="header">
                    <!--grid for the semester and the amount of students on each (for said course)-->
                        <ion-grid>
                            <ion-row>
                                <ion-col size={"3.5"}>                                
                                    { $t('homepage.semester') }:  
                                </ion-col>
                                <ion-col>
                                    <ion-label>{semester}</ion-label>
                                </ion-col>
                            </ion-row>
                            <ion-row>
                                <!--Set the opacity of the students and amount of them to half 
                                to show emphasis on the semester more-->
                                <ion-col size={"3.5"} style="opacity: 0.65;">
                                    { $t('faculty.homepage.students')}:
                                </ion-col>
                                <ion-col style="opacity: 0.6;">
                                    <ion-label>{students.length}</ion-label>
                                </ion-col>
                            </ion-row>
                        </ion-grid>
                    </ion-item>
                    
                    <ion-card-content  slot="content">
                        <table>
                            <thead>
                                <tr>
                                    <th>{$t('homepage.aem')}</th>
                                    <th>{$t('homepage.fullname')}</th>
                                </tr> 
                            </thead>

                            <tbody>
                                {#each students as student} 
                                    <tr>
                                        <td>{student.student.studentIdentifier ?? "-"}</td>
                                        <td>{student.student.familyName + ' ' + student.student.givenName}</td>
                                    </tr>
                                {/each}
                            </tbody>
                        </table>
                    </ion-card-content>
                </ion-accordion>
            </ion-card>
            {/each}
        </ion-accordion-group>
    {/await}
</ion-content>

<style>
    ion-col {
        align-items: center;
        justify-content: center;
        justify-self: center;
    }

    ion-item ion-label {
        color: var(--ion-color-primary-shade);
        margin-left: 0.25em;
        font-weight: 500;
    }

    table {
        width: stretch;
    }

    td {
        text-align: center;
    }

    th {
        color: var(--ion-color-primary-shade);
    }
</style>