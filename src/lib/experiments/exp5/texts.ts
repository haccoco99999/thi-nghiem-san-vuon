// Experiment 5's few texts that APPENDIX B does not have (names of places and buttons over the 3D view, what the
// parts without an md sentence are, and the task line between two steps). They are listed in docs/parallel/exp5.md
// under "New Vietnamese texts" for the owner.
export const T5 = {
  /** the round close-up's button */
  lensClose: 'Cất kính lúp',
  /** a drop zone of the pollen stick */
  petal: 'Cánh hoa',
  /** the ovules as keyboard drop places of the tube's tip: "Noãn 1" … "Noãn 8" */
  ovuleN: 'Noãn {0}',
  /** the tube's tip (a button the student drags down the style, then to an ovule) */
  tubeTip: 'Đầu ống phấn',
  /** the next dot to look at (said after the part's name) */
  nextDot: 'bộ phận tiếp theo',
  /** what the parts without a sentence in md.desc are */
  desc: {
    stamen: 'Là cơ quan sinh sản đực của hoa, gồm chỉ nhị và bao phấn.',
    filament: 'Là phần dài, mảnh, nâng đỡ bao phấn.',
    pistil: 'Là cơ quan sinh sản cái của hoa, gồm đầu nhụy, vòi nhụy và bầu nhụy.',
    ovule: 'Là phần nằm bên trong bầu nhụy.',
  },
  /** BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT before fertilization */
  lapseLocked: 'Hãy thực hiện thụ phấn và thụ tinh trước nhé.',
  /** the task once fertilization happened, before the fast forward */
  toLapse: 'Bấm BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT để xem bầu nhụy và noãn thay đổi.',
  /** the task at day 7 and once the seeds showed */
  keepGoing: 'Bấm TIẾP TỤC TUA NHANH.',
  /** the task once the ripe fruit lies cut on the plate */
  seeResults: 'Bấm XEM KẾT QUẢ.',
  /** the scene's description: what stands on the table later */
  plant: 'cây cà chua trong chậu',
  halves: 'quả cà chua cắt đôi trên đĩa',
  /** the scene's description at each stage: the names shown over the picture, what is lit, the fruit, the pot */
  labelsOn: 'Nhãn trên hình: {0}.',
  lit: '{0} và {1} được tô sáng.',
  fruitGreen: 'Quả còn xanh.',
  fruitRed: 'Quả đã chín đỏ.',
  potCut: 'Chậu cắt dọc cho thấy rễ cây trong đất.',
} as const;
