/**
 * Den färdiga texten till en AI som ska arbeta genom hubbens API (cllp/lifehub.app#1896). Knappen Kopiera instruktionen (`OpsApiInstruktion`) lägger den i urklipp.
 *
 * ⛔ EN TEXT PÅ ETT STÄLLE, för hubbens nycklar och för agentens sida i Mitt konto. Varje påstående kommer ur hubbens `openapi.json`, och appen prövar texten mot den: rubrikerna, att
 * anropen är POST om inget annat sägs, `/grupper` före `/jag`, och nejet med orsaken `hubb` för en nyckel som hör till en grupp. Därför räcker samma text för alla sorters nycklar.
 *
 * ⛔ NYCKELN STÅR ALDRIG I TEXTEN, och funktionen tar inte emot någon. Texten klistras in i en chatt, och en nyckel där är en nyckel i någon annans logg.
 *
 * Texten är skriven till en AI och inte till personen. Därför får den säga miljövariabel, rubrik och POST, och därför står den här och inte bland orden i vyn.
 */

/** Adressen för anropen: hubbens adress och `/api/v1`. @param {string} adress */
export const apiAdress = (adress) => `${String(adress).replace(/\/+$/, "")}/api/v1`;

/** @param {string} api */
function svenska(api) {
  return `Du ska arbeta med mig i Life Hub genom dess API.

Adressen: ${api}
Beskrivningen av alla anrop: ${api}/openapi.json
Beskrivningen är stor. Slå upp det du behöver.

Nyckeln ligger i miljövariabeln LIFEHUB_API_KEY. Den börjar med lh_ eller lha_. Be mig aldrig om den i chatten, och skriv aldrig ut den. Saknas den säger du det, så lägger jag in den.

Anropen är POST med JSON, om beskrivningen inte säger något annat. Skicka de här rubrikerna:
Authorization: Bearer <värdet i LIFEHUB_API_KEY>
Content-Type: application/json

Börja så här:
1. POST ${api}/grupper med kroppen {}. Svaret är grupperna, med id och namn. Skicka gruppens id som groupId i anropen efter det. Blir svaret nej med orsak "hubb" gäller nyckeln bara en grupp. Skicka då inget groupId.
2. POST ${api}/jag. Svaret säger vilken grupp det gäller, vad nyckeln får göra och hur många anrop som är kvar i dag.

Berätta sedan vad du ser. Ändra inget innan jag har sagt till.

Blir svaret nej står skälet i fältet "fel". Läs det innan du försöker igen.
`;
}

/** @param {string} api */
function engelska(api) {
  return `You will work with me in Life Hub through its API.

The address: ${api}
The description of all requests: ${api}/openapi.json
The description is large. Look up what you need.

The key is in the environment variable LIFEHUB_API_KEY. It starts with lh_ or lha_. Never ask me for it in the chat, and never print it. If it is missing, say so and I will add it.

Requests are POST with JSON, unless the description says otherwise. Send these headers:
Authorization: Bearer <the value of LIFEHUB_API_KEY>
Content-Type: application/json

Start like this:
1. POST ${api}/grupper with the body {}. The answer is the groups, with id and name ("namn"). Send the group's id as groupId in the requests after that. If the answer is no with orsak "hubb", the key is for one group only. Then send no groupId.
2. POST ${api}/jag. The answer says which group it is, what the key may do and how many requests are left today.

Then tell me what you see. Change nothing until I say so.

If the answer is no, the reason is in the field "fel", in Swedish. Read it before you try again.
`;
}

/**
 * @param {string} adress Hubbens adress, till exempel `https://hubb.exempel.se`. ⛔ Appen skickar in den: ramverket känner ingen.
 * @param {string} [sprak]
 * @returns {string}
 */
export const apiInstruktion = (adress, sprak) => (sprak === "en" ? engelska : svenska)(apiAdress(adress));
