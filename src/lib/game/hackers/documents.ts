/*
 * The classified documents found on the bank's desktop. They are in-universe artifacts, written
 * in English like the terminal lines, and every one of them is a joke: nothing here is real,
 * useful or true, and the "official" formatting is the point.
 */

export type DocumentId = 'nuclear' | 'client-list' | 'swiss-cheese' | 'rat-kebab' | 'dogelite';

export interface ClassifiedDoc {
	title: string;
	/** The rubber stamp on the corner */
	stamp: string;
	/** The file code under the title */
	code: string;
	body: readonly string[];
}

export const DOCUMENTS: Record<DocumentId, ClassifiedDoc> = {
	nuclear: {
		title: 'Nuclear Release Checklist (laminated)',
		stamp: 'COSMIC TOP SECRET',
		code: 'OP-WARM-KETTLE / ANNEX 4 / PAGE 2 OF 14',
		body: [
			'PRIOR AUTHORISATION',
			'- [x] The football has been located. It was under the sofa.',
			'- [x] The briefcase is open. It contains a sandwich and a second sandwich.',
			'- [ ] Two (2) keys turned at the same time. If the keys stick, do not use butter.',
			'- [ ] Confirm the target is not the canteen. The canteen is on the LEFT.',
			'POST-AUTHORISATION',
			'- [ ] Apologise to the neighbours for the noise.',
			'- [ ] Return the sandwiches to the fridge.',
			'- [ ] File form 27-B (in triplicate) with the ministry of doing it again.',
			'Signed: someone whose handwriting is a rising line with a smile at the end.'
		]
	},
	'client-list': {
		title: 'Little Black Book, page 4',
		stamp: 'DO NOT PHOTOCOPY',
		code: 'INVOICE SUBJECT: CONSULTING (MISC.)',
		body: [
			'CLIENTS WHO PAID IN CASH',
			'1. A gentleman called only "The Dentist" - paid in gold fillings.',
			'2. Three (3) raccoons in one trench coat - paid in shiny buttons.',
			'3. The concept of Tuesdays - paid in vibes.',
			'4. A hedge fund named after a dog - paid in one (1) dog.',
			'5. The island gift shop - paid in souvenir spoons.',
			'6. Someone\'s uncle, who "knows a guy" - paid in a promise.',
			'NOTES',
			'Page 5 is missing. Page 5 has always been missing.'
		]
	},
	'swiss-cheese': {
		title: 'Official Swiss Cheese Recipe',
		stamp: 'CERTIFIED CHEESY',
		code: 'CH-4002 / REGULATORY CHEDDAR EQUIVALENCE: 0',
		body: [
			'INGREDIENTS',
			'- 400 litres of milk, from a cow named Helvetica.',
			'- 1 copper kettle, inherited.',
			'- 3 kg of salt, or one (1) very sad winter.',
			'- Holes, to taste.',
			'METHOD',
			'1. Warm the milk until it hums in Swiss German.',
			'2. Stir clockwise, because counter-clockwise is for the French.',
			'3. Press the curd into a wheel and roll it down a hill. One (1) hill minimum.',
			'4. Age for six months in a cave with a view and a very patient cow.',
			'5. The holes are not mistakes. The holes are the product. Do not fill the holes.',
			'Serve with a tiny fork and a large opinion.'
		]
	},
	'rat-kebab': {
		title: 'Canteen Special: Rat Kebab',
		stamp: 'APPROVED FOR A LATE DINNER',
		code: 'KITCHEN COPY - DO NOT RETURN TO KITCHEN',
		body: [
			'SERVES: 4, or one hungry office.',
			'INGREDIENTS',
			'- One (1) rat, politically vetted.',
			'- Saffron, for the colour of the sauce.',
			'- 2 onions, chopped while arguing.',
			'- Flatbread, warm.',
			'METHOD',
			'1. Marinate the rat overnight in a statement that means several things.',
			'2. Skewer generously. Space is limited; use every part.',
			'3. Grill over a fire of old speeches. They burn well.',
			'4. Garnish with a slogan and a slice of lemon that was not there a minute ago.',
			'5. Serve with rice and strong tea, in glasses with no handle.',
			'WAITER\'S NOTE: if the customer asks what the meat is, say "the special".'
		]
	},
	dogelite: {
		title: 'DogeLite Whitepaper (abstract)',
		stamp: 'TO THE MOON',
		code: 'WHITEPAPER V0.3 - PAGE 1 OF 1 (OF 0)',
		body: [
			'DogeLite is a decentralised, dog-based, proof-of-good-boy digital asset.',
			'SUPPLY: infinite, but emotionally finite.',
			'BACKING: the full faith and credit of one (1) dog.',
			'CONSENSUS: whoever gets the ball first.',
			'ROADMAP:',
			'Q1 - launch. Q2 - moon. Q3 - the other moon. Q4 - apologies.',
			'RISK FACTORS: this is not financial advice, it is a sandwich.',
			'LEGAL: DogeLite is not a security. It is a very good boy.'
		]
	}
};

export const DOCUMENT_IDS = Object.keys(DOCUMENTS) as DocumentId[];
