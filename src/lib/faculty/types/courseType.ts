export type ExamStatistics = GradeBucket[]

export type GradeBucket = {
  examGrade: number,
  isPassed: 1 | 0
  total: number
}

export type AcademicPeriodType = {
    id: number;
    identifier: number | null;
    additionalType: string | null;
    alternateName: string | null;
    description: string | null;
    image: string | null;
    name: string | null;
    url: string | null;
    dateCreated: string | null;
    dateModified: string | null;
    createdBy: number | null;
    modifiedBy: number | null;
};

export type InstructorType = {
    id: number;
    familyName: string;
    givenName: string;
    category: string;
    department: string;
    locale: {
        id: number;
        object: number;
        inLanguage: string;
        familyName: string;
        givenName: string;
        category: string;
        expertise: string | null;
        specialty: string | null;
    } | null;
};

export type NewCourseType = {
    id: string;
    course: {
        id: string;
        displayCode: string;
        department: string;
        courseArea: number | null;
        name: string;
        subtitle: string | null;
        isEnabled: number;
        isShared: number;
        gradeScale: number;
        instructor: InstructorType | null;
        isCalculatedInScholarship: number;
        units: number | null;
        courseUrl: string | null;
        notes: string | null;
        replacedByCourse: string | null;
        replacedCourse: string | null;
        maxNumberOfRemarking: number | null;
        parentCourse: string | null;
        coursePartPercent: number | null;
        calculatedCoursePart: number;
        courseStructureType: number;
        courseSector: number | null;
        courseCategory: number | null;
        ects: number;
        isLocal: number;
        dateModified: string | null;
        calculatedInRegistration: number;
        metadata: string | null;
        locale: {
            id: string;
            object: string;
            inLanguage: string;
            name: string | null;
        } | null;
    };
    student: number;
    gradeYear: AcademicPeriodType;
    gradePeriod: AcademicPeriodType;
    courseTitle: string;
    semester: AcademicPeriodType;
    specialty: number;
    units: number;
    coefficient: number;
    grade: number | null;
    gradePeriodDescription: string | null;
    courseType: {
        id: number;
        name: string;
        abbreviation: string;
        obligatoryType: number;
        locale: {
            id: number;
            object: number;
            inLanguage: string;
            name: string;
            abbreviation: string;
        } | null;
    };
    calculateUnits: number;
    calculateGrade: number;
    registrationType: number;
    notes: string | null;
    programGroup: number | null;
    groupPercent: number | null;
    parentCourse: string | null;
    coursePercent: number | null;
    calculated: number;
    examPeriod: {
        id: number;
        name: string;
        isLate: number;
        alternateName: string;
        periods: number;
    } | null;
    hours: number | null;
    ects: number;
    lastRegistrationYear: AcademicPeriodType;
    lastRegistrationPeriod: AcademicPeriodType;
    percentileRank: number | null;
    courseStructureType: {
        id: number;
        name: string;
        isComplete: number;
    };
    isPassed: number;
    dateModified: string | null;
    repeated: number;
    formattedGrade: string | null;
    gradeExam: {
        id: number;
        course: string;
        year: number;
        examPeriod: number;
        description: string;
        notes: string | null;
        isLate: number;
        examDate: string | null;
        status: number;
        isCalculated: number;
        decimalDigits: number;
        name: string;
        resultDate: string | null;
        numberOfGradedStudents: number;
        completedByUser: number | null;
        dateCompleted: string | null;
        dateModified: string | null;
        gradeScale: number;
        instructors: {
            id: string;
            courseExam: number;
            instructor: InstructorType;
            dateModified: string | null;
        }[];
    } | null;
    studyProgramSpecialty: string | null;
    metadata: string | null;
    locale: {
        id: number;
        object: string;
        inLanguage: string;
        courseTitle: string | null;
        notes: string | null;
    } | null;
};


export type CourseDetails = NewCourseType['course'];


export type CourseClassCourse = Omit<CourseDetails, 'instructor'> & {
    instructor: number | null;
};

export type CourseClassInstructor = {
  "id": "string",
  "statusModified": "string",
  "maxNumberOfStudents": 0,
  "minNumberOfStudents": 0,
  "weekHours": 0,
  "totalHours": 0,
  "absenceLimit": 0,
  "numberOfStudents": 0,
  "title": "string",
  "mustRegisterSection": true,
  "dateModified": "string",
  "identifier": "string",
  "course": "string",
  "year": {
    "id": 0,
    "identifier": 0,
    "additionalType": "string",
    "alternateName": "string",
    "description": "string",
    "image": "string",
    "name": "string",
    "url": "string",
    "dateCreated": "string",
    "dateModified": "string",
    "createdBy": 0,
    "modifiedBy": 0
  },
  "period": 0,
  "status": 0,
  "department": "string",
  "sections": [
    {
      "id": 0,
      "section": 0,
      "sectionIndex": 0,
      "name": "string",
      "maxNumberOfStudents": 0,
      "notes": "string",
      "active": true,
      "sectionCategory": 0,
      "sectionFilter": "string",
      "dateModified": "string",
      "courseClass": "string",
      "instructor1": 0,
      "instructor2": 0,
      "instructor3": 0,
      "instructors": [
        {
          "id": "string",
          "courseClass": "string",
          "instructor": 0,
          "section": 0
        }
      ],
      "navigationLinks": [
        {
          "additionalType": "string",
          "identifier": "string",
          "id": 0,
          "alternateName": "string",
          "description": "string",
          "image": "string",
          "name": "string",
          "url": "string",
          "dateCreated": "string",
          "dateModified": "string",
          "createdBy": 0,
          "modifiedBy": 0
        }
      ]
    }
  ],
  "instructors": [
    {
      "id": "string",
      "allowEdit": true,
      "teachingHours": 0,
      "dateModified": "string",
      "courseClass": "string",
      "instructor": 0,
      "role": {
        "id": 0,
        "alternateName": "string",
        "identifier": 0,
        "additionalType": "string",
        "description": "string",
        "image": "string",
        "name": "string",
        "url": "string",
        "dateCreated": "string",
        "dateModified": "string",
        "createdBy": 0,
        "modifiedBy": 0
      }
    }
  ],
  "students": [
    {
      "id": "string",
      "finalGrade": 0,
      "absences": 0,
      "examGrade": 0,
      "section": 0,
      "units": 0,
      "coefficient": 0,
      "hours": "string",
      "ects": 0,
      "percentileRank": 0,
      "dateModified": "string",
      "isPassed": 0,
      "formattedGrade": "string",
      "sectionName": "string",
      "registration": 0,
      "courseClass": "string",
      "student": 0,
      "registrationType": 0,
      "examPeriod": 0,
      "autoRegistered": {
        "id": 0,
        "identifier": 0,
        "additionalType": "string",
        "alternateName": "string",
        "description": "string",
        "image": "string",
        "name": "string",
        "url": "string",
        "dateCreated": "string",
        "dateModified": "string",
        "createdBy": 0,
        "modifiedBy": 0
      },
      "status": 0,
      "semester": {
        "id": 0,
        "identifier": 0,
        "additionalType": "string",
        "alternateName": "string",
        "description": "string",
        "image": "string",
        "name": "string",
        "url": "string",
        "dateCreated": "string",
        "dateModified": "string",
        "locales": [
          {
            "id": 0,
            "inLanguage": "string",
            "name": "string",
            "alternateName": "string",
            "object": "string"
          }
        ],
        "locale": {
          "id": 0,
          "inLanguage": "string",
          "name": "string",
          "alternateName": "string",
          "object": "string"
        },
        "createdBy": 0,
        "modifiedBy": 0
      },
      "courseType": {
        "id": 0,
        "name": "string",
        "abbreviation": "string",
        "obligatoryType": true,
        "locales": [
          {
            "id": 0,
            "inLanguage": "string",
            "name": "string",
            "abbreviation": "string",
            "object": "string"
          }
        ],
        "locale": {
          "id": 0,
          "inLanguage": "string",
          "name": "string",
          "abbreviation": "string",
          "object": "string"
        }
      },
      "course": "string",
      "studentDepartment": "string",
      "attendances": [
        {
          "coefficient": 0,
          "id": 0,
          "additionalType": "string",
          "alternateName": "string",
          "description": "string",
          "image": "string",
          "name": "string",
          "url": "string",
          "dateCreated": "string",
          "dateModified": "string",
          "studentCourseClass": "string",
          "student": 0,
          "event": 0,
          "createdBy": 0,
          "modifiedBy": 0
        }
      ]
    }
  ],
  "statistic": {
    "id": 0,
    "hasRules": true,
    "examined": 0,
    "passed": 0,
    "late": 0,
    "studyGuideUrl": "string",
    "eLearningUrl": "string",
    "inLanguage": "string",
    "courseClass": "string",
    "registrationType": 0
  },
  "navigationLinks": [
    {
      "additionalType": "string",
      "identifier": "string",
      "id": 0,
      "alternateName": "string",
      "description": "string",
      "image": "string",
      "name": "string",
      "url": "string",
      "dateCreated": "string",
      "dateModified": "string",
      "createdBy": 0,
      "modifiedBy": 0
    }
  ],
  "locales": [
    {
      "id": 0,
      "inLanguage": "string",
      "title": "string",
      "displayCode": "string",
      "object": "string"
    }
  ],
  "locale": {
    "id": 0,
    "inLanguage": "string",
    "title": "string",
    "displayCode": "string",
    "object": "string"
  },
  "oneRoster": {
    "id": "string",
    "sourcedId": "string",
    "href": "string",
    "title": "string",
    "classCode": "string",
    "school": "string",
    "courseClass": "string"
  }
};

/* Done some changes for the instructors */
export type CourseClassType = {
    id: string;
    course: string;
/*     course: CourseClassCourse;
    year: number;*/
    year: AcademicPeriodType
    period: number;
    status: number;
    statusModified: string | null;
    maxNumberOfStudents: number | null;
    minNumberOfStudents: number | null;
    weekHours: number | null;
    totalHours: number | null;
    absenceLimit: number | null;
    numberOfStudents: number | null;
    title: string;
    mustRegisterSection: number;
    department: string;
    dateModified: string | null;
    /** Key the external courses.auth.gr catalogue is indexed by. */
    identifier: string;
    /* instructors: CourseClassInstructor[]; */
    instructors?: CourseClassInstructor[]; //added these
    parentCourse?: string | null;
    childCourses?: CourseClassType[];
};

export type ProfessorClass = {
  absenceLimit: number;
  course: string;
  title: string;
  courseSemester: number;
  period: {
    name: string;
    id: number;
  };
  year: {
    alternateName: string;
    id: number;
  };
  department: {
    name: string;
  };
  numberOfStudents: number;
  maxNumberOfStudents: number;
  totalHours: number;
  weekHours: number;
  instructors: {
    id: string;
    instructor: {
      familyName: string;
      givenName: string;
    };
  }[];
  sectionNames: Set<string>;
  professorNames: Set<string>;
  navigationLinks: [{
    url: string;
  }];
  sections: [{
    name: string;
  }];
  statistic: {
    examined: number;
    passed: number;
  };
  students: {
    absences: number,
    coefficient: number,
    courseClass: string,
    dateModified: string,
    ects: number,
    examGrade: number,
    examPeriod: number,
    finalGrade: number,
    formattedGrade: string,
    hours: string,
    id: string,
    isPassed: number,
    section: number,
    percentileRank: number,
    registration: number,
    registrationType: number,
    sectionName: string,
    student: number,
    units: number,
  }[];
}

/** One course inside a registration (instructors/me/registrations?$expand=classes). */
export type StudentCourseClass = {
    id: string;
    registration: number;
    courseClass: CourseClassType;
    student: number;
    finalGrade: number | null;
    registrationType: number;
    absences: number | null;
    examPeriod: number | null;
    autoRegistered: number;
    examGrade: number | null;
    section: number | null;
    status: number;
    units: number | null;
    coefficient: number | null;
    hours: number | null;
    semester: number;
    courseType: NewCourseType['courseType'];
    ects: number;
    percentileRank: number | null;
    dateModified: string | null;
    course: string;
    isPassed: number;
    formattedGrade: string | null;
    sectionName: string | null;
    studentDepartment: string;
};

export type StudentRegistration = {
    id: number;
    student: number;
    registrationYear: AcademicPeriodType;
    registrationPeriod: AcademicPeriodType;
    registrationDate: string | null;
    registrationModifiedDate: string | null;
    registrationType: number;
    status: AcademicPeriodType;
    semester: number;
    hasFees: number;
    paid: number;
    notes: string | null;
    dateModified: string | null;
    classes: StudentCourseClass[];
};

export type ProfessorCourseClass = {
  "id": "string",
  "statusModified": "string",
  "maxNumberOfStudents": 0,
  "minNumberOfStudents": 0,
  "weekHours": 0,
  "totalHours": 0,
  "absenceLimit": 0,
  "numberOfStudents": 0,
  "title": "string",
  "mustRegisterSection": true,
  "dateModified": "string",
  "identifier": "string",
  "course": "string"
}

export type course = {
    "id": "string",
    "courseTitle": "string",
    "specialty": 0,
    "units": 0,
    "coefficient": 0,
    "grade": 0,
    "gradePeriodDescription": "string",
    "calculateUnits": true,
    "calculateGrade": true,
    "registrationType": 0,
    "notes": "string",
    "groupPercent": 0,
    "parentCourse": "string",
    "coursePercent": 0,
    "calculated": true,
    "hours": 0,
    "ects": 0,
    "percentileRank": 0,
    "isPassed": 0,
    "dateModified": "string",
    "repeated": 0,
    "formattedGrade": "string",
    "course": "string",
    "student": 0,
    "gradeYear": {
      "id": 0,
      "identifier": 0,
      "additionalType": "string",
      "alternateName": "string",
      "description": "string",
      "image": "string",
      "name": "string",
      "url": "string",
      "dateCreated": "string",
      "dateModified": "string",
      "createdBy": 0,
      "modifiedBy": 0
    },
    "gradePeriod": {
      "id": 0,
      "identifier": 0,
      "additionalType": "string",
      "alternateName": "string",
      "description": "string",
      "image": "string",
      "name": "string",
      "url": "string",
      "dateCreated": "string",
      "dateModified": "string",
      "createdBy": 0,
      "modifiedBy": 0
    },
    "semester": {
      "id": 0,
      "identifier": 0,
      "additionalType": "string",
      "alternateName": "string",
      "description": "string",
      "image": "string",
      "name": "string",
      "url": "string",
      "dateCreated": "string",
      "dateModified": "string",
      "createdBy": 0,
      "modifiedBy": 0
    },
    "courseType": {
      "id": 0,
      "name": "string",
      "abbreviation": "string",
      "obligatoryType": true,
      "locales": [
        {
          "id": 0,
          "inLanguage": "string",
          "name": "string",
          "abbreviation": "string",
          "object": 0
        }
      ],
      "locale": {
        "id": 0,
        "inLanguage": "string",
        "name": "string",
        "abbreviation": "string",
        "object": 0
      }
    },
    "programGroup": 0,
    "examPeriod": {
      "id": 0,
      "name": "string",
      "isLate": true,
      "alternateName": "string",
      "periods": 0,
      "academicPeriods": [
        {
          "id": 0,
          "identifier": 0,
          "additionalType": "string",
          "alternateName": "string",
          "description": "string",
          "image": "string",
          "name": "string",
          "url": "string",
          "dateCreated": "string",
          "dateModified": "string",
          "createdBy": 0,
          "modifiedBy": 0
        }
      ],
      "locales": [
        {
          "id": 0,
          "inLanguage": "string",
          "name": "string",
          "alternateName": "string",
          "object": 0
        }
      ],
      "locale": {
        "id": 0,
        "inLanguage": "string",
        "name": "string",
        "alternateName": "string",
        "object": 0
      }
    },
    "lastRegistrationYear": {
      "id": 0,
      "identifier": 0,
      "additionalType": "string",
      "alternateName": "string",
      "description": "string",
      "image": "string",
      "name": "string",
      "url": "string",
      "dateCreated": "string",
      "dateModified": "string",
      "createdBy": 0,
      "modifiedBy": 0
    },
    "lastRegistrationPeriod": {
      "id": 0,
      "identifier": 0,
      "additionalType": "string",
      "alternateName": "string",
      "description": "string",
      "image": "string",
      "name": "string",
      "url": "string",
      "dateCreated": "string",
      "dateModified": "string",
      "createdBy": 0,
      "modifiedBy": 0
    },
    "courseStructureType": {
      "id": 0,
      "name": "string",
      "isComplete": true
    },
    "gradeExam": 0,
    "studyProgramSpecialty": "string",
    "childCourses"?: course[]
  }
