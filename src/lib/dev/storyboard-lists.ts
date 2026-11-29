// Development only: the lists under the storyboard grid (copied into HANDOFF.md, "FOR THE OWNER TO REVIEW").

/** facts I had to assume to draw or stage the experiments */
export const ASSUMED: string[] = [
  'Scale: each experiment is a tabletop model at its own scale (table 2.6 x 1.5 units). Exp1: 1 unit ≈ 50 cm, so the 12 cm bean plant (FX.air) is 0.24 units tall and the 25 cm plant 0.5.',
  'Exp1: a 15-day mung bean plant is drawn with 5 oval single leaves spiralling up a thin stem (no trifoliate leaves yet); at 25 cm it has about 10 leaves.',
  'Exp1: pot B starts with dry, lighter soil (it has no water); watering turns it dark.',
  'Exp1: the bins (black or clear) lift off by themselves when the results show, so pot B and its roots can be seen; during the run the plant inside the black bin is seen dimly (the bin is drawn slightly open toward the camera).',
  'Exp1, exp2: roots are shown with a half cut-away pot (front half removed) and the roots drawn on the soil section.',
  'Exp1: the placards "CHẬU A – ĐỐI CHỨNG" / "CHẬU B – THÍ NGHIỆM" are shown as small paper flags "A ĐỐI CHỨNG" / "B THÍ NGHIỆM" stuck in the soil, with the full text in the HTML (pot names on drop zones and in the info table).',
  'Exp2: the plant is a generic upright leafy plant (no species), 8 oval leaves.',
  'Exp3: the cages have glass walls on a coloured frame (green for cage 1, orange for cage 2) and wood-shaving bedding; the lid is a flat panel in the frame colour. Cage 1 keeps its lamp inside on the left.',
  'Exp3: a weak chick is shown fluffed, huddled and paler; a chick that does not survive lies down with closed eyes (two short lines) and paler colours.',
  'Exp4: the rat\'s anatomy in the see-through view is simplified: nose → one airway (trachea) → two bronchi → two lungs; stomach and bladder are simple shapes.',
  'Exp5: the tomato flower is a big teaching model on a wooden base: 5 green sepals, 5 pointed yellow petals bent back, 5 anthers joined into a cone with narrow gaps (so the style shows between them), green ovary with 8 ovules.',
  'Exp5: in the pollen-tube step the three front anthers also fade to a ghost so the style and the tube inside the cone can be seen; in the observation step (cut view) the stamens stay whole as the spec says.',
  'Exp8: the "inside the body" scenes (cells, embryo) are a separate small set with a soft purple backdrop, reached by a fade through the haze colour; it hangs above the table so the table is never in frame.',
  'Exp5: the fruit cut shows 4 jelly chambers; the seeds sit in the jelly.',
  'Exp6: samples sit on the soil surface (the potato and the sweet potato half buried); each pot is on a numbered paper pad (its labelled place).',
  'Exp7: the butterfly species is not named: drawn as a soft orange butterfly with dark wing edges and a cream band on the forewings; the new adult looks like the male.',
  'Exp7: the eggs are laid as a cluster of 14 small pale eggs under the big leaf; the caterpillar is green with a light spine line and darker head, 11 segments.',
  'Exp7: the garden corner sits in a low soil tray on the table; the sorting pads VỊ TRÍ 1–4 are in front of it.',
  'Exp8: the boar is a slightly darker pink and has no teats; the sow shows two rows of small teats. A newborn piglet has a larger head in proportion.',
  'Exp8: the "inside the body" scenes use a soft purple curved backdrop behind the table; cells float above the table.',
];

/** models that are hard to draw correctly, and the plan for each */
export const HARD_MODELS: { model: string; plan: string }[] = [
  { model: 'Wilting and dying bean plant (exp1)', plan: 'One parametric model: stem bend (droop), leaf hang (wilt), per-leaf colour steps green → pale → yellow → brown from the palette, fallen leaves on the soil, darker stem base for rot. progressAt(day) drives the numbers; no new geometry per day.' },
  { model: 'Roots at the end (exp1, exp2, exp5)', plan: 'Half cut-away pot (lathe with half the angle) with a flat soil section; roots drawn as thin tubes on the section plane; length, spread, thickness and colour come from evaluate().visual.' },
  { model: 'See-through rat with airway and lungs (exp4)', plan: 'Fur shell switches to a faceted ghost material (30% opacity, no depth write); organs are solid faceted shapes inside; the airway is a tube along a fixed path that molecules follow.' },
  { model: 'Cut tomato flower (exp5)', plan: 'Each petal, sepal and the ovary wall are split into back and front halves at build time; the front halves move to a ghost mesh; stamens and pistil stay solid. Glowing dots are small bright balls placed at fixed points per part.' },
  { model: 'Pollen tube growing down the style (exp5)', plan: 'A tube along fixed points from the stigma to the ovary; the shown length follows the pointer projected onto that path (never off the style).' },
  { model: 'Butterfly (exp7)', plan: '4 flat faceted wings on hinges along the body (open/closed angle), 6 thin legs, 2 antennae with clubs; flapping = hinge angle over time. Emerging: wings scaled small and crumpled (wet), then grow.' },
  { model: 'Caterpillar crawling and moulting (exp7)', plan: '11 balls placed along a path each frame (no skinning); length per moult from LENGTH_MM; the old skin is a paler copy left behind.' },
  { model: 'Pupa cut view (exp7)', plan: 'Lathe-shaped case as a 30% ghost with folded wings, eyes, legs and proboscis inside as simple shapes, plus 4 glowing dots.' },
  { model: 'Pig, sow and piglet (exp8)', plan: 'One parametric pig (body, head, snout disc with two nostrils, folded triangular ears, 4 legs with hooves, curly tail tube); young = smaller with a bigger head; sex changes colour and teats.' },
  { model: 'Embryo and fetus (exp8)', plan: 'Cell balls (1, 2, 4, 8, 16 cells) inside a clear coat; then a curled tube body with a head that grows limb buds; the fetus floats in a pink ghost bubble.' },
  { model: 'Kalanchoe plantlets (exp6)', plan: 'Notched leaf outline; at each notch a tiny two-leaf plantlet with a thin root, scaled by growth.' },
];

/** new Vietnamese texts this version needs (not in APPENDIX B); listed for the owner */
export const NEW_TEXTS: { where: string; text: string }[] = [
  { where: 'Keyboard drop zone (all tables)', text: 'Bàn thí nghiệm / Bàn quan sát (the table labels already exist; used as zone names)' },
  { where: 'Exp1 drop zones', text: 'Chậu cây A, Chậu cây B (tray names reused as zones)' },
  { where: 'Exp2 drop zones', text: 'Lá cây · Thân cây · Đất trong chậu; for gases: "Vào trong lá" · "Ra ngoài lá"' },
  { where: 'Exp3 drop zones', text: 'Chuồng 1 · Chuồng 2 (tray names reused)' },
  { where: 'Exp4 drop zones', text: '"Cạnh chuột" (next to the rat); for gases: "Vào mũi chuột" · "Ra ngoài cơ thể"' },
  { where: 'Exp5 drop zones', text: 'Hoa cà chua · Bao phấn · Đầu nhụy · Cánh hoa · Vòi nhụy · Bầu nhụy · "Noãn {0}" (1 to 8) · "Giữa noãn"' },
  { where: 'Exp6 drop zones', text: 'the place names md.places and pot names md.pots (reused); classify: "Cây ở chậu {0}"' },
  { where: 'Exp7 drop zones', text: '"Khu vực quan sát" · "Cành đậu" (perch branch) · "Lá to" (the big leaf) · "Cạnh sâu non"; slots VỊ TRÍ 1–4 (reused)' },
  { where: 'Exp8 drop zones', text: '"Cạnh trứng" (near the egg) · KHU VỰC HEO ĐỰC / HEO CÁI (reused) · "Ô số {0}" (sorting slots)' },
  { where: 'Toasts', text: '"Đóng thông báo" (close button name)' },
  { where: 'Loading', text: '"Đang tải thí nghiệm…"' },
  { where: 'Tray scroll buttons', text: '"Cuộn khay sang trái" · "Cuộn khay sang phải"' },
  { where: 'Card used mark (screen readers)', text: '"đã dùng"' },
  { where: 'Scene description (examples)', text: '"Trên bàn có: {0}." · "Chưa có gì trên bàn." · "Đang tua nhanh: {0}."' },
  { where: 'Lens / tool states', text: '"Bấm để cất kính" (put the magnifier away) · "Bấm để cất thước"' },
  { where: 'Garden flags (home 3D scene, one per experiment)', text: 'ĐẬU XANH · TRAO ĐỔI KHÍ · GÀ CON · CHUỘT BẠCH · HOA CÀ CHUA · NHÂN GIỐNG · BƯỚM · HEO. Short tags, not titles; "NHÂN GIỐNG" is a new term (the texts say "cây con mọc từ…"), and "TRAO ĐỔI KHÍ" names only one of the two topics of Experiment 2' },
  { where: 'Phone layout', text: '"Bảng thông tin" (name of the bottom sheet) · "Mở bảng thông tin" / "Thu gọn bảng thông tin" (its handle) · "THÍ NGHIỆM {0}" (short title in the top bar when the full title does not fit) · "Bước {0}/{1}: …" (compact step line)' },
  { where: 'Experiment page with an unknown number', text: '"Không có thí nghiệm này." (404 message)' },
];
