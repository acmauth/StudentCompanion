<script lang="ts">
    import { chevronBack,arrowUpRightBoxOutline } from 'ionicons/icons';
    import { addIcons } from 'ionicons';
	import { neoUniversisGet } from '$services/dataService';
    import elearningLogo from '$assets/homepage/quickLinks/elearningLogo.png';
    import { t } from '$methods/i18n';
	import SubPageHeader from '$common/SubPageHeader.svelte';
	import type { ProfessorClass } from '$src/lib/faculty/types/courseType';
	import CourseGradesChart from '$src/lib/faculty/courses/CourseGradesChart.svelte';
	import CoursePageSkeleton from '$src/lib/faculty/courses/CoursePageSkeleton.svelte';
	import { navController } from 'ionic-svelte';
	import StudentsList from '$src/lib/faculty/courses/StudentsList.svelte';
	import type { ProfessorClassStudent } from '$src/lib/faculty/courses/student';


    addIcons({
        'chevron-back' : chevronBack,
        arrowUpRightBoxOutline
    });

    const grades = [0,1,2,3,4,5,6,7,8,9,10];
    const gradesFrequency = [1, 25, 12, 6, 35, 15, 21, 28, 32, 40, 26];
    const maxFrequency = Math.max(...gradesFrequency);
    
    let gradesFrequencyBackground : number[] = [] ;
    for (let i = 0; i<gradesFrequency.length; i++) {
        gradesFrequencyBackground[i] = maxFrequency;
    }    

    export let courseID: string;

    let absenceLimit : number = 0;
    let course: string = '';
    let courseSemester : number = 0;
    let department : string = '';
    let gradeAverage : number = 0; // <--change this to 0
    let graded : number = 0; // <--change this to 0
    let gradedAndPassed : number = 0; //people who passed it
    let gradePassedAverage : number = 0; // <--change this to 0
    let maxNumberOfStudents: number = 0;
    let numberOfStudents : number = 0;
    let period : string = ''; 
    let periodID : number;
    let professorNames : Set<string> = new Set();
    let sectionNames : Set<string> = new Set();
    let students : ProfessorClassStudent[]; 
    let title: string = '';
    let totalHours : number = 0;
    let weekHours : number = 0;
    let year : string = '';
    let yearID : number; 
    let eLearningLink: string | undefined;
    let eLearningWarning : boolean = false; // when true shows toast warning
    let studentsWarning : boolean = false; // when true shows toast warning

    let data : ProfessorClass[];

    async function gatherClassData() {
        console.log("gathering data for course id: ", courseID);
        
        data = (await neoUniversisGet(`instructors/me/classes?$filter=id eq '${courseID}'&$expand=department,period,status,navigationLinks,statistic,students,sections($expand=navigationLinks,instructors),instructors($expand=instructor($select=InstructorSummary),role)`
        ,{lifetime: 1200})).value;
        console.log("Main data for the course is brought here: ",data);

        const studentList = (await neoUniversisGet(`instructors/me/classes/${courseID}/students?$expand=student($expand=department($expand=locale)),courseType($expand=locale),courseClass($expand=status)&$top=-1`,{lifetime:1200})).value;
        console.log("students list is: ", studentList);

        //assign basic data from api to local variables
        absenceLimit = data[0].absenceLimit;
        course = data[0].course; 
        //courseSemester = something;
        department = data[0].department.name;
        maxNumberOfStudents = data[0].maxNumberOfStudents;
        numberOfStudents = data[0].numberOfStudents;
        period = data[0].period.name;  
        periodID = data[0].period.id;
        students = studentList;
        console.log("students after assigning is: ", students);
        title = data[0].title;
        weekHours = data[0].weekHours;
        year = data[0].year.alternateName; 
        yearID = data[0].year.id;

        if (data[0].totalHours !== null) {
            totalHours = data[0].totalHours;
        }

        for (const instructor of data[0].instructors) {
            //simplifying the code by assigning instructor.instructor to details in stead of writing every time
            const details = instructor.instructor;

            professorNames.add(`${details.familyName} ${details.givenName}`);
        }

        for (const section of data[0].sections) {
            sectionNames.add(section.name)
        }

        if (data[0].navigationLinks?.length > 0) {
            eLearningLink = data[0].navigationLinks[0].url;
        }

        console.log("period ID is: ", periodID);

        if (students.length>0) {
            for (let i = 0; i < students.length; i++) {
                if (students[i].examPeriod != null) {
                    if ((periodID == 1 && (students[i].examPeriod==1 || students[i].examPeriod==2)) || periodID == 2 && (students[i].examPeriod==3 || students[i].examPeriod==4)) {
                        console.log("got here, grade is: ",students[i].formattedGrade);
                        graded++;
                        if (students[i].formattedGrade !== null) {
                            gradeAverage+=Number(students[i].formattedGrade);
                            if (Number(students[i].formattedGrade)>5) {
                                gradePassedAverage+=Number(students[i].formattedGrade);
                                gradedAndPassed++;
                            }
                        }
                    }
                }
            }
            console.log("graded: ",graded, " gradedAndPassed :", gradedAndPassed);
            if (graded != 0) {
                gradeAverage = gradeAverage/graded;
                gradeAverage = Math.floor(gradeAverage*100)/100;
                console.log("average grade overall: ",gradeAverage);
            }
            if (gradePassedAverage != 0 ) {
                gradePassedAverage = gradePassedAverage/gradedAndPassed;
                gradePassedAverage = Math.round(gradePassedAverage*100)/100;
                console.log("average grade passed: ",gradePassedAverage);
            }
        }
        const exams = (await neoUniversisGet(`instructors/me/exams`,{lifetime: 1200}));
        console.log("exams is: ", exams);
    }

    async function eLearningClick() {
        if (!eLearningLink) {
            eLearningWarning = true;
            console.log("eLearningLink is empty");
        }
        else {
            console.log("eLearningLink is: ", eLearningLink);
            window.open(eLearningLink, '_blank');
            console.log("eLearningButton clicked and opened (?)");
        }
    }

    async function studentsClick() {
        if (! (students.length > 0) ) {
            studentsWarning = true;
        }
        else {
            navController.push(StudentsList, {maxNumberOfStudents: maxNumberOfStudents, title: title,numberOfStudents: numberOfStudents, students: students})
        }
    }
</script>

<ion-content fullscreen>
    {#await gatherClassData()}
        <SubPageHeader title={'#'+courseID} stackedNav/>

        <CoursePageSkeleton/>
    {:then}
        <SubPageHeader title={title} subtitle={'#' + course} stackedNav/>

            <ion-card-content>
                <ion-chip>
                    <ion-text class="chipText">{year}</ion-text>
                    <ion-label>{$t('faculty.course.academic_year_short')}</ion-label>
                </ion-chip>
                <ion-chip>
                    <ion-text class="chipText">{period}</ion-text>
                    <ion-label>{$t('course.period')}</ion-label>
                </ion-chip>
                <ion-chip>
                    <ion-text class="chipText">{courseSemester}o</ion-text>
                    <ion-label>{$t('homepage.semester')}</ion-label>
                </ion-chip>
            </ion-card-content>

            <ion-card-content class="general-info">
                <ion-chip>
                    <ion-text class="chipText">
                        {#if weekHours == null}
                            - 
                        {:else}
                            {weekHours}
                        {/if}
                    </ion-text>
                    <ion-label>{$t('course.weekly_hours_short')}</ion-label>
                </ion-chip>
                <ion-chip>
                    <ion-text class="chipText">
                        {totalHours > 0 ? totalHours : "-"}
                    </ion-text>
                    <ion-label>{$t('faculty.course.total_hours')}</ion-label>
                </ion-chip>
                <ion-chip 
                    role="button"
                    tabindex="0"
                    on:click={studentsClick}
                    on:keydown={studentsClick}>
                    <ion-text class="chipText">
                        {numberOfStudents}
                    </ion-text>
                    <ion-label>
                        {#if numberOfStudents===1} <!--plural vs single-->
                            {$t('faculty.progress.student')}
                        {:else}
                            {$t('faculty.progress.students')}
                        {/if}
                    </ion-label>
                    <ion-icon name="arrow-up-right-box-outline"></ion-icon>
                </ion-chip>
            </ion-card-content>

            <ion-toast
                is-open={studentsWarning}
                message={$t('faculty.studentsList.toast')}
                duration={2000}
                position="bottom"
                color="warning"
                on:didDismiss={() => studentsWarning = false}
            />

            <ion-card-content>
                <ion-chip>
                    <ion-text class="chipText">{department}</ion-text>
                </ion-chip>
                <ion-chip>
                    <ion-text class="chipText">{absenceLimit ?? '-'}</ion-text>
                    <ion-label>{$t('faculty.course.absenceLimit')}</ion-label>
                </ion-chip>
            </ion-card-content>

        <ion-card>
            <ion-card-content class="Sections">
                {#if sectionNames.size > 0}
                    <ion-card-subtitle class="SectionsHeader">Tμήματα:</ion-card-subtitle>
                        {#each sectionNames as name,index}
                            <ion-chip>
                                <ion-text class="chipText">{index+1}o</ion-text>
                                <ion-label>{name}</ion-label>
                            </ion-chip>
                        {/each}
                {:else}
                    <ion-content-subtitle>Δεν υπάρχουν τμήματα</ion-content-subtitle>
                {/if}
            </ion-card-content>

            <ion-item-divider class="section-divider" />

            <ion-card-content class="instructors-info">
                {#if professorNames.size>0}
                    <ion-card-subtitle class="instructors-header">Διδάσκοντες</ion-card-subtitle>
                    {#each professorNames as name} 
                        <ion-chip>
                            <ion-label>{name}</ion-label>
                        </ion-chip>
                    {/each}
                {:else}
                    <ion-card-subtitle class="instructors-header">Δεν υπάρχουν διαθέσιμοι διδάσκοντες</ion-card-subtitle>
                {/if} 
            </ion-card-content>
        </ion-card>

        {#if (eLearningLink)}
            <ion-card style="margin-top: 0.5rem">
                <ion-card-content>
                    <ion-chip
                    role="button"
                    on:click={eLearningClick}
                    on:keydown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            eLearningClick();
                        }
                    }}
                    tabindex="0"
                    class="eLearningChip">
                        <img src={elearningLogo} alt="eLearning"/>
                        <ion-label>eLearning</ion-label>
                    </ion-chip>
                </ion-card-content>
                <ion-toast
                    is-open={eLearningWarning}
                    message="eLearning link is not available. Try again later"
                    duration={2000}
                    position="bottom"
                    color="warning"
                    on:didDismiss={() => eLearningWarning = false}
                />
            </ion-card>
        {/if}

        <ion-card class="chart">
            <ion-card-content>
                <CourseGradesChart {grades} {gradesFrequency} {gradesFrequencyBackground} {maxFrequency}/>
            </ion-card-content>
            <ion-card-content class="StatChipsGrid">
                <ion-chip class="StatChip">
                    <ion-label class="valueLabel">{graded > 0 ? gradeAverage : "-"}</ion-label>
                    <ion-label class="descLabel">{$t('course.average')}</ion-label>
                </ion-chip>
                <ion-chip class="StatChip">
                    <ion-label class="valueLabel">{graded}</ion-label>
                    <ion-label class="descLabel">{$t('course.graded_students')}</ion-label>
                </ion-chip>
                <ion-chip class="StatChip">
                    <ion-label class="valueLabel">{gradePassedAverage > 0 ? gradePassedAverage : "-"}</ion-label>
                    <ion-label class="descLabel">{$t('course.successfull_average')}</ion-label>
                </ion-chip>
            </ion-card-content>
        </ion-card>

        <ion-card style="margin-bottom: 1rem;" >
            <ion-card-content class="examSection">
                <ion-card-subtitle class="examStatistic">
                    <ion-label>{$t('course.passed')}</ion-label>
                    <ion-text class="chipText">{ gradedAndPassed }</ion-text>
                </ion-card-subtitle>
            </ion-card-content>
            <ion-item-divider class="section-divider"/>
            <ion-card-content class="examSection">
                <ion-card-subtitle class="examStatistic">
                    <ion-label>{$t('course.failed')}</ion-label>
                    <ion-text class="chipText">{graded - gradedAndPassed}</ion-text>
                </ion-card-subtitle>
            </ion-card-content>
        </ion-card>
    {/await}
</ion-content>

<style>
    ion-content {
        padding: 1rem;
    }
    
    ion-card {
        box-shadow: var(--shadow-md);
        margin: 0 1rem;
    }

    ion-card-content {
        display: flex;
        align-items: center;
        justify-content: center;
    }
    
    ion-card-subtitle {
        text-align: center;
    }
    
    ion-chip {
        gap: 0.35rem;
        zoom: 0.75;
        white-space: nowrap;
        background-color: var(--second-track);
        justify-content: center;
    }

    ion-icon {
        color: var(--ion-color-primary-shade);
        zoom: 0.75;
    }
    
    ion-label {
        text-align: center;
    }

    ion-text {
        color: var(--app-color-primary-dark);
        font-weight: 500;
        text-align: center;
        margin: auto;
    }
    
    .chart {
        --background: transparent;
        --color: inherit;
        box-shadow: none;
        border: none;
        align-items: center;
    }

    .chipText {
        color: var(--ion-color-primary-shade);
    }

    .descLabel {
        white-space: normal;
        overflow-wrap: break-word;
    }

    .eLearningChip {
        display: flex;
        justify-content: center;
        align-items: center;
    }

    .examStatistic {
        display: grid;
        justify-content: start;
        align-items: start;
        grid-template-columns: 100% 10%;
    }

    .examSection {
        justify-content: start; 
        align-items: start;
    }

    .general-info {
        padding-bottom: 0.75rem;
    }
    
    .instructors-info {
        padding-top: 0.75rem;

        display: grid;
        grid-template-columns: repeat(2, max-content);
        justify-content: center;
    }

    .instructors-header {
        grid-column: span 2;
        justify-self: center;
    }

    .section-divider {
        justify-self: center;
        --background: transparent;
        --padding-start: 0;
        --inner-padding-end: 0;
        min-height: 1px;
        margin: 0 1rem;
    }

    .Sections {
        display: grid;
        grid-template-columns: repeat(2, max-content);
        justify-content: center;
    }

    .SectionsHeader {
        grid-column: span 2;
        justify-content: center;
        justify-self: center;
    }

    .StatChip {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: start ;
        text-align: center;
        flex: 1;
        box-sizing: border-box;
        padding: 0.5rem;

        background-color: var(--app-color-grade-graph-fill);
        color: var(--app-color-stat-graph);
    }

    .StatChipsGrid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        align-items: stretch;
    }

    .valueLabel {
        font-weight: bolder;
        font-size: clamp(4vw,4.5vw,5vw);
        color: var(--ion-color-primary-shade);
    }

</style>