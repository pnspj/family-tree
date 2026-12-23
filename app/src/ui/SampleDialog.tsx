// Choose which sample family to open: the small default one, or the large one with more complex ties.
import { largeSampleFile, sampleFile } from '../core/sample';
import type { FamilyFile } from '../core/types';
import { Modal } from './Modal';

const SAMPLES = [
  { title: '小さな家族（7人）', note: '祖父母・父母・おじ・きょうだい。はじめての方はこちら', make: sampleFile },
  { title: '大きな家族（27人）', note: '5世代の親戚。離婚・再婚した人や、亡くなった人も出てきます', make: largeSampleFile },
];

export function SampleDialog(props: { replacing: boolean; onOpen: (f: FamilyFile) => void; onClose: () => void }) {
  return (
    <Modal title="サンプルを開く" onClose={props.onClose}>
      {props.replacing && <p class="sample-warning">いまの家系図は消えて置き換わります。先に「JSONで書き出す」で保存しておくと安心です。</p>}
      <div class="sample-choices">
        {SAMPLES.map((s) => (
          <button type="button" key={s.title} onClick={() => props.onOpen(s.make())}>
            <strong>{s.title}</strong>
            <span>{s.note}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
