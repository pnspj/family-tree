// Dialogs for exporting / importing the family as a JSON file. The file holds the whole family
// unencrypted, so both ask to read a short note first. The full cautions are in the guide page
// (tools/build_guide.py); keep these to a summary and a link.
import { useState } from 'preact/hooks';
import { GUIDE_URL } from '../legal';
import { Modal } from './Modal';

function GuideLink({ anchor, children }: { anchor: string; children: string }) {
  return (
    <a href={`${GUIDE_URL}#${anchor}`} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

function Agree({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label class="check agree">
      <input type="checkbox" checked={checked} onChange={() => onChange(!checked)} />
      上の注意を読みました
    </label>
  );
}

export function ExportDialog({ onExport, onClose }: { onExport: () => void; onClose: () => void }) {
  const [agreed, setAgreed] = useState(false);
  return (
    <Modal title="JSONファイルに書き出す" onClose={onClose} wide>
      <div class="caution" role="note">
        <p class="caution-title">ちゅうい！</p>
        <p>
          この ファイルには、かぞくの なまえや たんじょうびが そのまま はいっているよ。
          <br />
          <strong>かぞくに わたすのは だいじょうぶ。インターネットには のせないでね</strong>。
          <br />
          おとなの ひとと いっしょに つかおう。
        </p>
        <p class="guide-link">
          <GuideLink anchor="share">くわしい せつめい（かぞくに わたす とき）</GuideLink>
        </p>
      </div>
      <p class="adult-note">大人の方へ：ファイルは暗号化されていません。保存する場所と、渡す相手を確かめてください。</p>
      <Agree checked={agreed} onChange={setAgreed} />
      <div class="form-actions">
        <button
          type="button"
          class="primary"
          disabled={!agreed}
          onClick={() => {
            onExport();
            onClose();
          }}
        >
          書き出す
        </button>
      </div>
    </Modal>
  );
}

export function ImportDialog(props: { existingCount: number; onExportCurrent: () => void; onChooseFile: () => void; onClose: () => void }) {
  const [agreed, setAgreed] = useState(false);
  return (
    <Modal title="JSONファイルを読み込む" onClose={props.onClose} wide>
      <div class="caution" role="note">
        <p class="caution-title">ちゅうい！</p>
        <p>
          じぶんや かぞくが かきだした ファイルを よみこもう。
          <br />
          <strong>だれが つくったか わからない ファイルは よみこまないでね</strong>。
        </p>
        <p class="guide-link">
          <GuideLink anchor="import">くわしい せつめい（よみこむ とき）</GuideLink>
        </p>
      </div>
      {props.existingCount > 0 && (
        <div class="confirm">
          <p>このブラウザーにはいま家系図（{props.existingCount}人）があります。読み込むと丸ごと置き換わり、元に戻せません。</p>
          <button type="button" onClick={props.onExportCurrent}>
            いまの家系図を先に書き出す
          </button>
        </div>
      )}
      <Agree checked={agreed} onChange={setAgreed} />
      <div class="form-actions">
        <button
          type="button"
          class="primary"
          disabled={!agreed}
          onClick={() => {
            props.onChooseFile(); // must run in the click handler to open the file picker
            props.onClose();
          }}
        >
          ファイルを選ぶ
        </button>
      </div>
    </Modal>
  );
}
