/**
 * LAYOUT PREVIEW ONLY. Hand-written inputs that exercise each banner through the
 * real decision engine. They are NOT model outputs and must never be presented
 * as results. Remove the preview switcher once demo replay works, or keep it
 * clearly labelled.
 */
export const PREVIEW_INPUTS = {
  ABSTAIN: {
    region: 'south_asia',
    response: { image_usable: true, top3: [{ species: 'Lycodon aulicus', p: 0.55 }, { species: 'Bungarus caeruleus', p: 0.35 }, { species: 'Ptyas mucosa', p: 0.1 }] },
  },
  POTENTIALLY_VENOMOUS: {
    region: 'south_asia',
    response: { image_usable: true, top3: [{ species: 'Daboia russelii', p: 0.86 }, { species: 'Python bivittatus', p: 0.08 }, { species: 'Echis carinatus', p: 0.06 }] },
  },
  NOT_LISTED: {
    region: 'south_asia',
    response: { image_usable: true, top3: [{ species: 'Ptyas mucosa', p: 0.84 }, { species: 'Xenochrophis piscator', p: 0.1 }, { species: 'Naja naja', p: 0.06 }] },
  },
};
