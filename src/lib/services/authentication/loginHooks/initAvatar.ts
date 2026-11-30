import { neoUniversisGet } from "$services/dataService"
import { avatarStore } from "$methods/avatar/avatarStore";
import { first, defaultColors } from "$methods/avatar/registry";
import { getAuthClient } from "$services/authentication/OIDCClient";
import appConfig from "$src/app.config";

export async function initAvatar(){
    // Runs after a successful login, so the tenant is persisted
    const tenant = getAuthClient()?.tenant;
    if (!tenant) throw new Error('No tenant found');

    let personalData = await neoUniversisGet(
			appConfig.auth[tenant].profileEndpoint
		);
    
    const male = personalData.person.gender == 'Α';
    const female = personalData.person.gender == 'Γ';

    const defaultConfig = {
		style: 'circle',
		clothing: 'hoodie',
		clothingGraphic: first('clothingGraphic'),
		mouth: 'smile',
		nose: 'default',
		eyes: 'default',
		eyebrows: 'default',
		top: 'shaggyMullet',
		facialHair: null,
		accessories: null,
		colors: defaultColors()
	};

    const maleDefaultConfig = {
		style: 'circle',
		clothing: 'hoodie',
		clothingGraphic: first('clothingGraphic'),
		mouth: 'smile',
		nose: 'default',
		eyes: 'default',
		eyebrows: 'default',
		top: 'shortCurly',
		facialHair: null,
		accessories: null,
        colors: {...defaultColors(), background: "#5c66e6"}
	};

    const femaleDefault = {
		style: 'circle',
		clothing: 'hoodie',
		clothingGraphic: first('clothingGraphic'),
		mouth: 'smile',
		nose: 'default',
		eyes: 'default',
		eyebrows: 'default',
		top: 'straightAndStrand',
		facialHair: null,
		accessories: null,
        colors: {...defaultColors(), background: "#ff5c77"}
	};

    if (male) {
        avatarStore.set(maleDefaultConfig)
    } else if (female) {
        avatarStore.set(femaleDefault)
    } else {
        avatarStore.set(defaultConfig)
    }

}