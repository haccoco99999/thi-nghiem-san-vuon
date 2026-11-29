// Experiment 7's few texts that APPENDIX B does not have (names of places and buttons over the 3D view). They are
// listed in docs/parallel/exp7.md under "New Vietnamese texts" for the owner to review.
export const T7 = {
  /** the big leaf of the host plant (a drop zone of the female, the leaf card and the ruler) */
  leaf: 'Chiếc lá lớn',
  /** next to the female on the branch (where the male is let go to mate) */
  female: 'Gần bướm cái',
  /** next to the caterpillar (the leaf, the ruler, the magnifier) */
  larva: 'Gần sâu non',
  /** the egg cluster under the leaf (the magnifier) */
  eggs: 'Cụm trứng',
  /** the pupa under the branch (the magnifier) */
  pupa: 'Nhộng dưới cành',
  /** the male on the branch, a button over the 3D view (the tray card keeps the name "BƯỚM ĐỰC") */
  maleFly: 'Bướm đực trên cành',
  /** the start of the scene's description ("Trên bàn có: …") */
  corner: 'góc vườn có cây với chiếc lá lớn, cành cây và bông hoa hồng',
  /** in the scene's description once the caterpillar has hatched */
  shells: 'vỏ trứng',
  /** in the scene's description once the butterfly has come out */
  emptyCase: 'vỏ nhộng',
  /** after a sentence of the task: "Sau đó bấm ▶ TIẾP TỤC." */
  thenPress: 'Sau đó bấm {0}.',
  /** the round close-up's button, with the name on its chip (the visible text is part of the button's name) */
  lensClose: 'Cất kính lúp: {0}',
  /** said when the ruler is laid along the caterpillar */
  measured: 'Sâu non dài {0} mm.',
  /** the ruler's reading over the 3D view: "16 mm" */
  mm: '{0} mm',
  /** a stage card on its place (the panel's list of the sorting): "VỊ TRÍ 1: TRỨNG" */
  slotCard: '{0}: {1}',
} as const;
