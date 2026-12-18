// One character per eighth note. Uppercase is the lower octave.
// A dash sustains the previous note and a dot is a rest.
const pitches: Record<string, number> = {
  G: -5,
  A: -3,
  B: -1,
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
  C: 12,
  D: 14,
  E: 16,
  F: 17,
  x: 1,
  y: 8,
  z: 10,
};
const chords: Record<string, number[]> = {
  C: [0, 4, 7],
  G: [-5, -1, 2],
  F: [-7, -3, 0],
  D: [-10, -6, -3],
  a: [-3, 0, 4],
  d: [-10, -7, -3],
  E: [-8, -4, -1],
  e: [-8, -5, -1],
  A: [-3, 1, 4],
  B: [-2, 2, 5],
};
function arrange(name: string, subtitle: string, bpm: number, score: string) {
  const pattern = score
    .trim()
    .split(/\s+/)
    .flatMap((bar) => {
      const chord = chords[bar[0]],
        notes = bar.slice(1);
      return [...notes].map((symbol, i) => ({
        chord,
        i,
        meter: notes.length,
        note: pitches[symbol],
        duration: 1 + (notes.slice(i + 1).match(/^-*/)?.[0].length ?? 0),
      }));
    });
  return { name, subtitle, bpm, pattern };
}
const carol = "Holiday carol";
export const arrangements = [
  arrange(
    "City Lights",
    "Warm keys · 97 bpm",
    97,
    `
    Ce---g-ed aA--ce--g Ff---e-dc Gd---G---
    Cc-egC--b aa--eg-e- Ff--ag-ed Gd---G--d
    Ce--dg--e ac--eg-a- Fc--af--e Gd--BG--d
    Ce-g-C--b aa--g-e-c Ff-e-d-c- Cc-------`,
  ),
  arrange(
    "Midnight Waltz",
    "A lilting piano tune · 73 bpm",
    73,
    `
    ac-e-a- ag-a-c- Ff-a-C- Fe---cd
    Gd-g-b- Ga--g-d Ce-g-C- EBy-e--
    aa-ecBA ac-e-a- FC-a-f- dd-f-a-
    Gg-b-D- GC-b-g- Ce--dc- Cc-----`,
  ),
  arrange(
    "Winter Drift",
    "Slow bells · 69 bpm",
    69,
    `
    aa---e--c Ff---c--- Ce---g-ed Gd---B---
    ac--eag-e Ff--ac--- Cg---e-c- Gd-------
    Fa---C--a Ce---g--- dd---f-ed Gd--BG---
    Ce---g--e ac--A-c-- Ff---e-d- Cc-------`,
  ),
  arrange(
    "Jingle Bells",
    "Sleigh bells · Holiday classic",
    124,
    `
    Ce-e-e--- Ce-e-e--- Ce-g-c--d Ce-------
    Ff-f-f--f Ce-e-ee-- Gd-d-e-d- Gg-------
    Ce-e-e--- Ce-e-e--- Ce-g-c--d Ce-------
    Ff-f-f--f Ce-e-ee-- Gg-g-f-d- Cc-------`,
  ),
  arrange(
    "Auld Lang Syne",
    "Scottish New Year song",
    88,
    `
    Cc--dc-e- Gd--cd--e Cg--ga--- ag-----ea
    Cg--ee-c- Fd--cd--e Cc--AA--- GG-----g-
    Ca--ag-e- Gd--cd--e Ca--aC--- ag-----ea
    Cg--ee-c- Fd--cd--e Cc--AA--- Cc-----G-`,
  ),
  arrange(
    "Deck the Halls",
    carol,
    116,
    `
    Cg--fe-d- Cc-d-e-c- GdedcB-d- Cc---..ef
    Cg--fe-d- Cc-d-e-c- GdedcB-d- Cc-------
    Gd--ef-d- Ce--fg-d- CegabC-b- Ga-g-----
    Cg--fe-d- Cc-d-e-c- Fa-agf-d- Cc-------`,
  ),
  arrange(
    "We Wish You a Merry Christmas",
    carol,
    110,
    `
    Cc-cdcb Aa-a-a- Dd-dedc GB-G-G-
    Ee-efed ac-a-GG
    Gd-B-G- Cc---G-
    Cc-c-c- GB---B- ac-B-A- GG---GG
    Ce-e-e- Fd---GG Gd-B-G- Cc---G-`,
  ),
  arrange(
    "Silent Night",
    "Candlelight · Christmas carol",
    76,
    `
    Cg-age- Cg-age- GD-D-b- CC-C-g-
    Fa-aCba Cg-age- Fa-aCba Cg-age-
    GD-DFDb CC---E- CC-g-ec Cc-----`,
  ),
  arrange(
    "Joy to the World",
    carol,
    114,
    `
    CC---b--a Cg---f-e- Gd---c--- Gg-----ab
    CC-----CC Gb---a--g Ff---e--- Gd-------
    Ce-e-e-ef Cg-----fe dddddef-- Ff-----ed
    Cc-c-c-cd Ce-f-g--- CegC---a- Cg-feG-d- Cc-------`,
  ),
  arrange(
    "O Christmas Tree",
    "German Christmas song",
    96,
    `
    Cc-cccd Ce-e-ee Gd-efB- Cc---G-
    Cc-cccd Ce-e-ee Gd-efB- Cc---g-
    Cg-eeeg Fg-fffg Gg-dddf Ce-eeG-
    Cc-cccd Ce-e-ee Gd-efB- Cc---G-`,
  ),
  arrange(
    "Üsküdar’a Gider İken",
    "Istanbul folk tune · Variation",
    112,
    `
    aA-e-e-e- afefge-e- dd-d-d-cd EefedcBA-
    aA-e-e-e- afefge-e- dd-d-d-cd aefedcBA-
    ae-agfedc dd-f-edcd Ee-fedyB- aA-Bcd-cB
    aa-agefge dd-f-edcd Ee-dcByB- aA-------`,
  ),
  arrange(
    "Istanbul at Midnight",
    "Original · Turkish-style New Year",
    128,
    `
    dd-efg-f-e AxdexA---A dd-fag-fed Bz-agf-e-d
    AexA-x-d-e dd-f-g-afg Aa-geexA-x dd---Axd-e
    da-agfed-f Bz-zag-f-g Aa-geexA-x dd---f-g-a
    Bg-fgd-z-a da-gfe-d-f AexA-exA-x dd--------`,
  ),
  arrange(
    "Bosphorus Snow",
    "Original · Turkish-style New Year",
    118,
    `
    aA-Bce-dc EByBe-dcB aA-cea-ge dd-fed-cB
    ac-eagfed EeyB-d-cB aA-Bce-dB aA---ByB-
    aa-agf-ed df-agf-ed Ee-dcByBe aA-cea-ge
    Ff-edc-df Ee-dcByB- ac-BcByB- aA-------`,
  ),
];
