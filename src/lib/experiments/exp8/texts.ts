// Experiment 8's few texts that APPENDIX B does not have (names of places and buttons over the 3D view, the scene's
// description). They are listed in docs/parallel/exp8.md under "New Vietnamese texts" for the owner to review.
export const T8 = {
  /** the two pigs on the table while they are being identified (names that do not give the answer away) */
  leftPig: 'Con heo bên trái',
  rightPig: 'Con heo bên phải',
  /** the magnifier's places: the two pigs on the table */
  maleAt: 'Heo đực trên bàn',
  femaleAt: 'Heo cái trên bàn',
  /** the magnifier's places in the phase of the cells (the sperm, the egg in the dish or on their pig's area) */
  spermAt: 'Các tinh trùng',
  eggAt: 'Tế bào trứng',
  /** the sperm in the dish and the egg in the dish: buttons over the 3D view (drag them, or pick and choose a place) */
  spermBtn: 'Tinh trùng trong đĩa',
  eggBtn: 'Trứng trong đĩa',
  /** the same once on their pig's area (a click names them again) */
  spermOn: 'Tinh trùng ở khu vực heo đực',
  eggOn: 'Trứng ở khu vực heo cái',
  /** the sperm around the big egg (one button; the nine others are the same sperm for the drag) */
  swimmer: 'Một tinh trùng',
  /** near the big egg (where a sperm is let go to fertilize it) */
  nearEgg: 'Gần trứng',
  /** the big egg (a click on it says what to do) */
  bigEgg: 'Trứng lớn',
  /** the zygote (a button over the 3D view, and a place of the magnifier) */
  zygote: 'Hợp tử',
  /** the growing embryo (the magnifier's place) */
  embryo: 'Phôi đang phát triển',
  /** the fetus in the pink bubble (the magnifier's place) */
  fetus: 'Thai trong bụng mẹ',
  /** the newborn piglet on the table (a button over the 3D view, and a place of the magnifier) */
  piglet: 'Heo con trên bàn',
  /** the mother on the table (a place of the magnifier) */
  mother: 'Heo mẹ trên bàn',
  /** the round close-up's button */
  lensClose: 'Cất kính phóng đại: {0}',
  /** the close-up's labels */
  lensZygote: 'HỢP TỬ',
  lensFetus: 'THAI',
  /** the start of the scene's description ("Trên bàn có: …") */
  dish: 'đĩa kính có tinh trùng và trứng',
  inside: 'khung nhìn bên trong cơ thể heo mẹ',
  bubble: 'thai trong bọc màu hồng',
  piglets: 'ba heo con xếp cạnh nhau',
  cards: 'tám ô xếp thẻ',
  zygoteWord: 'hợp tử',
  tenSperm: 'các tinh trùng',
  young: 'heo con',
  /** a thing of the inside and the mark it shows: "phôi (Ngày 10)" */
  atMark: '{0} ({1})',
  /** the task once a phase is over: "Em đã hoàn thành giai đoạn này. Bấm ▶ TIẾP TỤC." */
  thenPress: 'Bấm {0}.',
  /** a stage card on its place (the panel's list of the sorting): "VỊ TRÍ 1: TINH TRÙNG + TRỨNG" */
  slotCard: '{0}: {1}',
  /** a place for a stage card: "VỊ TRÍ 1" */
  slot: '{0} {1}',
  /** the time bar's slider: its name and the mark it shows ("Ngày 10") */
  barName: '{0}: {1}',
  /** the frame and the size of a compared piglet over the 3D view */
  sizeTag: 'Kích thước: {0}',
  sizes: ['nhỏ', 'vừa', 'lớn'],
  /** a review list button: "XEM LẠI GIAI ĐOẠN: GIAI ĐOẠN 1: …" is too long; the stage title alone is the name */
  reviewOf: '{0}',
} as const;
