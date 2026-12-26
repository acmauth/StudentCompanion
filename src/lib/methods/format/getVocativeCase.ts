import { removeDiacritics } from './removeDiacritics';

/*
* This function returns the vocative case of a given name.
* It can handle names with spaces or hyphens, and it preserves the case of the input.
*
* Names in -ας/-άς/-ης/-ής just drop the final -ς:
*   Κώστας -> Κώστα, Θωμάς -> Θωμά, Γιάννης -> Γιάννη, Ηρακλής -> Ηρακλή
* Names in -ος pick their ending according to where the word is stressed:
*   οξύτονα (last syllable)          -ός -> -έ   Στυλιανός -> Στυλιανέ
*   παροξύτονα (second from the end) -ος -> -ο   Γιώργος -> Γιώργο, Νίκος -> Νίκο
*     except those in PAROXYTONES_IN_E    -ος -> -ε   Κωνσταντίνος -> Κωνσταντίνε
*   προπαροξύτονα (third from the end) -ος -> -ε Αλέξανδρος -> Αλέξανδρε, Λάζαρος -> Λάζαρε
* Names with no accent at all (e.g. written in capitals) give no stress to go by, so
* the number of syllables decides: up to two take -ο (ΝΙΚΟΣ -> ΝΙΚΟ), longer ones take
* -ε (ΑΛΕΞΑΝΔΡΟΣ -> ΑΛΕΞΑΝΔΡΕ), except those in LONG_PAROXYTONES (ΓΙΩΡΓΟΣ -> ΓΙΩΡΓΟ).
* Names in -ων/-ωρ take -α: Πλάτων -> Πλάτωνα, Έκτωρ -> Έκτορα
*
* Example: getVocativeCase('Αλέξανδρος') returns 'Αλέξανδρε'
* Example: getVocativeCase('Αλέξανδρος Μπακογιάννης') returns 'Αλέξανδρε Μπακογιάννη'
*/
export function getVocativeCase (name: string): string {
    return name
        .split(/([\s-]+)/)     // the capturing group keeps the separators
        .map(getVocativeCaseSingle)
        .join("");
}

/*
* Names that none of the rules below can produce.
* Key is the name in lowercase without accents, value is [how many letters to drop, what to put in their place].
*/
const IRREGULAR: Record<string, [number, string]> = {
    'λεων': [2, 'οντα']     // Λέων -> Λέοντα (not Λέωνα)
};

/*
* Names stressed on the second syllable from the end that take -ε instead of -ο.
* In lowercase without accents.
*/
const PAROXYTONES_IN_E = new Set(['κωνσταντινος', 'αυγουστινος']);

/*
* Names in -ο that analyseStress counts as three syllables or more. Only looked up when
* the name is written without an accent, as the accent alone is enough otherwise.
* In lowercase without accents.
*/
const LONG_PAROXYTONES = new Set([
    'γιωργος', 'γιαννος', 'γιαγκος', 'αλεκος', 'βαλεντινος', 'ερρικος', 'λεοναρδος',
    'λυκουργος', 'μανουσος', 'μαρινος', 'ματθαιος', 'ροδολφος', 'φραγκισκος'
]);

export function getVocativeCaseSingle (name: string): string {
    // An accent may be stored as a separate character (NFD); merge it with its letter.
    name = name.normalize('NFC');

    const irregular = IRREGULAR[lookupKey(name)];
    if (irregular) {
        return replaceEnding(name, irregular[0], irregular[1]);
    }

    if (/(ας|άς|ης|ής)$/i.test(name)) {
        return name.slice(0, -1);
    }

    if (/(ος|ός|ων|ών|ωρ|ώρ)$/i.test(name)) {
        return maleInOS(name);
    }

    return name;
}

function maleInOS(name: string): string {
    if (/(ωρ|ώρ)$/i.test(name)) {
        return replaceEnding(name, 2, 'ορα');   // Έκτωρ -> Έκτορα, Νέστωρ -> Νέστορα
    }

    if (/ών$/i.test(name)) {
        return replaceEnding(name, 1, 'ντα');   // Ξενοφών -> Ξενοφώντα
    }

    if (/ων$/i.test(name)) {
        return replaceEnding(name, 1, 'να');    // Πλάτων -> Πλάτωνα, Σόλων -> Σόλωνα
    }

    const { syllables, stressFromEnd } = analyseStress(name);
    const key = lookupKey(name);

    switch (stressFromEnd) {
        case 1:     // Στυλιανός -> Στυλιανέ
            return replaceEnding(name, 2, 'έ');
        case 2:     // Γιώργος -> Γιώργο, but Κωνσταντίνος -> Κωνσταντίνε
            return replaceEnding(name, 2, PAROXYTONES_IN_E.has(key) ? 'ε' : 'ο');
        case 0:     // no accent to go by: ΝΙΚΟΣ -> ΝΙΚΟ, ΓΙΩΡΓΟΣ -> ΓΙΩΡΓΟ, ΑΛΕΞΑΝΔΡΟΣ -> ΑΛΕΞΑΝΔΡΕ
            return replaceEnding(name, 2, syllables <= 2 || LONG_PAROXYTONES.has(key) ? 'ο' : 'ε');
        default:    // Αλέξανδρος -> Αλέξανδρε
            return replaceEnding(name, 2, 'ε');
    }
}

function lookupKey(name: string): string {
    return removeDiacritics(name).toLowerCase();
}

const VOWELS = 'αεηιουω';
const STRESSED = 'άέήίόύώΐΰ';
const DIAERESIS = 'ϊϋΐΰ';
const DIPHTHONGS = ['αι', 'ει', 'οι', 'υι', 'ου', 'αυ', 'ευ', 'ηυ'];
const PLAIN_VOWEL: Record<string, string> = {
    'ά': 'α', 'έ': 'ε', 'ή': 'η', 'ί': 'ι', 'ό': 'ο', 'ύ': 'υ', 'ώ': 'ω',
    'ΐ': 'ι', 'ΰ': 'υ', 'ϊ': 'ι', 'ϋ': 'υ'
};

/*
* Counts the syllables and tells which one carries the accent, from the end of the word:
* 1 for οξύτονα, 2 for παροξύτονα, 3 (or more) for προπαροξύτονα,
* and 0 when the word carries no accent mark at all.
*/
function analyseStress(name: string): { syllables: number; stressFromEnd: number } {
    const word = name.toLowerCase();
    let syllables = 0;
    let stressedSyllable = 0;

    for (let i = 0; i < word.length; i++) {
        const letter = word[i];
        if (!isVowel(letter)) continue;

        let stressed = STRESSED.includes(letter);
        const next = word[i + 1];
        // A diphthong (ου, αι, ευ, ...) counts as a single syllable, unless the
        // first letter is accented (Μάιος) or the second one carries a diaeresis (Κάιν).
        if (!stressed && next && isVowel(next) && !DIAERESIS.includes(next)
            && DIPHTHONGS.includes(plainVowel(letter) + plainVowel(next))) {
            stressed = STRESSED.includes(next);
            i++;
        }

        syllables++;
        if (stressed) stressedSyllable = syllables;
    }

    return {
        syllables,
        stressFromEnd: stressedSyllable === 0 ? 0 : syllables - stressedSyllable + 1
    };
}

function plainVowel(letter: string): string {
    return PLAIN_VOWEL[letter] ?? letter;
}

function isVowel(letter: string): boolean {
    return VOWELS.includes(plainVowel(letter));
}

/*
* Swaps the last letters of a name, keeping the capitalisation of the original
* ending: Γιώργος -> Γιώργο, but ΓΙΩΡΓΟΣ -> ΓΙΩΡΓΟ.
*/
function replaceEnding(name: string, letters: number, ending: string): string {
    const oldEnding = name.slice(-letters);
    const isUpperCase = oldEnding === oldEnding.toUpperCase();
    return name.slice(0, -letters) + (isUpperCase ? ending.toUpperCase() : ending);
}