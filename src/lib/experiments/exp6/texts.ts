// Experiment 6's few texts that APPENDIX B does not have (names of places and buttons over the 3D view, the reason
// of the locked start button, the scene's description). They are listed in docs/parallel/exp6.md under "New
// Vietnamese texts" for the owner to review.
export const T6 = {
  /** the round close-up's button: {0} = what its chip shows (md.lens[i]), so its name holds its visible text */
  lensClose: 'Cất kính phóng đại: {0}',
  /** a drop zone's accessible name, starting with the number it shows: {0} = the number, {1} = its full name */
  zoneName: '{0}: {1}',
  /** a growing pot's button over the 3D view (a click brings the camera close): {0} = md.pots[i] */
  zoomPot: 'Nhìn gần {0}',
  /** the plant in a pot, a drop zone of the cards HẠT, RỄ, THÂN, LÁ: {0} = md.pots[i] */
  plantIn: 'Cây ở {0}',
  /** why ▶ BẮT ĐẦU QUAN SÁT cannot be pressed yet */
  startLocked: 'Nút này mở khi có ít nhất 1 chậu đã có vật mẫu và đã được tưới nước.',
  /** the scene's description: a pot that has its sample, and one that was watered */
  withSample: '{0} có {1}',
  watered: 'đã tưới nước',
  /** the scene's description from NGÀY 14 on: the card put in a pot ({0} = md.classify.cards[i]) and, at the end, the
   *  paper tag over its plant ({0} = md.compare[i]) */
  cardIn: 'thẻ {0}',
  tagOver: 'nhãn {0}',
} as const;
