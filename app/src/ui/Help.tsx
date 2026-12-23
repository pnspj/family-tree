// "使い方" page: how to add people, switch the viewpoint, and show or pass on the family tree.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo } from 'preact/hooks';
import { sampleFile } from '../core/sample';
import type { FamilyFile } from '../core/types';
import { GUIDE_URL } from '../legal';
import { DEFAULT_PREFS } from '../prefs';
import { TreeContent, useTreeModel } from './TreeDrawing';
// Captured from the sample family by tools/capture_form.mjs.
import personFormShot from '../assets/person-form.png';

const PAD = 12;
const FIGURE_PEOPLE = ['kazuko', 'kenichi', 'misaki', 'ren'];

/** Four people of the sample family, seen from `egoId`. */
function figureFile(egoId: string): FamilyFile {
  const f = sampleFile();
  return {
    ...f,
    persons: f.persons.filter((p) => FIGURE_PEOPLE.includes(p.id)),
    unions: f.unions.map((u) => ({ ...u, partners: [u.partners[0], u.partners[1]].map((p) => (p && FIGURE_PEOPLE.includes(p) ? p : null)) as [string | null, string | null] })),
    settings: { ...f.settings, egoId },
  };
}

function ViewpointFigure({ egoId, caption }: { egoId: string; caption: string }) {
  const file = useMemo(() => figureFile(egoId), [egoId]);
  const model = useTreeModel(file, DEFAULT_PREFS);
  const { width, height } = model.layout;
  return (
    <figure class="help-fig">
      <figcaption>{caption}</figcaption>
      <svg class="tree-static script-kanji" viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${height + PAD * 2}`}>
        <TreeContent file={file} prefs={DEFAULT_PREFS} model={model} />
      </svg>
    </figure>
  );
}

export function HelpPage({ back }: { back: ComponentChildren }) {
  useEffect(() => window.scrollTo(0, 0), []);
  return (
    <div class="about help">
      <h1>かけいずの使い方</h1>

      <section class="about-sec" aria-labelledby="help-add">
        <h2 id="help-add">家族を追加する</h2>
        <ol class="about-points">
          <li>画面の上の「へんしゅう」を押します。</li>
          <li>もう登録してある人のカードを押します。</li>
          <li>「＋ 配偶者」「＋ きょうだい」など、その人とのつながりを選び、名前を入れて「追加する」を押します。</li>
        </ol>
        <figure class="about-fig about-shot">
          <img src={personFormShot} alt="カードを押すと開く画面。上に「家族を追加」のボタン、その下に名前の入力欄が並ぶ" loading="lazy" />
        </figure>
        <p class="hint">まちがえたときは、同じ画面の「つながりを直す」か「削除…」で直せます。</p>
      </section>

      <section class="about-sec" aria-labelledby="help-ego">
        <h2 id="help-ego">だれから見た続柄かを変える</h2>
        <ol class="about-points">
          <li>画面の上の「みる」を押します。</li>
          <li>基準にしたい人のカードを押します。全員の続柄が、その人から見たものに変わります。</li>
        </ol>
        <div class="help-figs">
          <ViewpointFigure egoId="ren" caption="蓮さんから見ると、和子さんは「祖母」" />
          <ViewpointFigure egoId="misaki" caption="お母さんの美咲さんを押すと「義母」に" />
        </div>
      </section>

      <section class="about-sec" aria-labelledby="help-share">
        <h2 id="help-share">家族に見せる・渡す</h2>
        <h3>見せる・画像で渡す</h3>
        <p>画面をいっしょに見るほか、「メニュー」の「印刷・画像で保存…」で、紙に印刷したり、画像にして送ったりできます。</p>
        <h3>家系図のデータを渡す・別の端末に移す</h3>
        <ol class="about-points">
          <li>「メニュー」の「JSONで書き出す…」で、家系図のファイルを保存します。</li>
          <li>そのファイルを家族に送るか、自分の別の端末に移します。</li>
          <li>受け取った端末でかけいずを開き、「JSONファイルを読み込む」で選びます。</li>
        </ol>
        <p class="help-note">
          渡したい相手だけに送り、インターネットには載せないでください。くわしくは「
          <a href={`${GUIDE_URL}#share`} target="_blank" rel="noopener">
            仕組みと注意
          </a>
          」へ。
        </p>
      </section>

      <div class="about-footer">{back}</div>
    </div>
  );
}
