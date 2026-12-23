// Agreement to the terms and the privacy policy. New visitors are asked in a dialog when they start
// entering their own data (the sample needs no agreement). After a terms update, people who agreed
// to an earlier version are asked on a screen of its own before their family is shown.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { GUIDE_URL, PRIVACY_URL, TERMS_CHANGE, TERMS_URL } from '../legal';
import { AboutPage } from './About';
import { LogoCards } from './Logo';
import { Modal } from './Modal';

export function ConsentDialog({ onAgree, onClose }: { onAgree: () => void; onClose: () => void }) {
  const form = useRef<HTMLDivElement>(null);
  // Modal focuses the checkbox, which on phones scrolls past the notes: start at the top instead.
  useLayoutEffect(() => {
    form.current?.closest('.modal')?.scrollTo(0, 0);
  }, []);
  return (
    <Modal title="ご利用の前に" onClose={onClose} wide>
      <div ref={form}>
        <ConsentForm onAgree={onAgree} />
      </div>
    </Modal>
  );
}

export function RenewedConsentScreen({ onAgree }: { onAgree: () => void }) {
  const [showAbout, setShowAbout] = useState(false);
  if (showAbout) {
    const back = (
      <button type="button" class="primary about-start" onClick={() => setShowAbout(false)}>
        もどる
      </button>
    );
    return <AboutPage action={back} footer={back} />;
  }
  return (
    <div class="consent">
      <h1>
        <LogoCards />
      </h1>
      <section class="consent-card" aria-labelledby="consent-title">
        <h2 id="consent-title">利用規約などが改定されました</h2>
        <ConsentForm renewed onAgree={onAgree} />
      </section>
      <button type="button" class="link-button" onClick={() => setShowAbout(true)}>
        このアプリについて
      </button>
    </div>
  );
}

function ConsentForm({ renewed, onAgree }: { renewed?: boolean; onAgree: () => void }) {
  const [agreed, setAgreed] = useState(false);
  const link = (href: string, text: string) => (
    <a href={href} target="_blank" rel="noopener">
      {text}
    </a>
  );
  return (
    <div class="consent-form">
      <p>{renewed ? `おもな変更：${TERMS_CHANGE}改めて同意をお願いします。` : '自分の家系図を作る前に、ご確認ください。'}</p>
      <ul class="consent-points">
        <li>データはこのブラウザーの中だけに保存されます。消えることもあるので、ときどき控えを保存してください。</li>
        <li>家族・親族への受け渡しは想定内の使い方です。公開やSNSへの投稿はおすすめしません。</li>
        <li>お子さまが使うときは、保護者の方が見守ってください。</li>
      </ul>
      <p>くわしい注意は「{link(GUIDE_URL, '仕組みと注意')}」にまとめています。お子さまと一緒に読めます。</p>
      <div class="consent-check">
        <input id="consent-agree" type="checkbox" checked={agreed} onChange={() => setAgreed(!agreed)} />
        <label for="consent-agree">
          {link(TERMS_URL, '利用規約')}と{link(PRIVACY_URL, 'プライバシーポリシー')}に同意します
        </label>
      </div>
      <p class="hint">未成年の方が使うときは、保護者の方が同意してください。</p>
      <div class="form-actions">
        <button type="button" class="primary" disabled={!agreed} onClick={onAgree}>
          同意してはじめる
        </button>
      </div>
    </div>
  );
}
