import translations from '../content/german-learning-catalog.json' with {type:'json'};

export const germanText=value=>Object.hasOwn(translations,value)?translations[value]:value;
