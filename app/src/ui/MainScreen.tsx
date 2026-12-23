// The tree screen: toolbar (mode, script, menu), a line with the viewpoint and a hint, and the tree.
import type { FamilyFile } from '../core/types';
import type { BoolPref, ViewPrefs } from '../prefs';
import type { Action } from './appState';
import { AppMenu, type MenuDialog } from './AppMenu';
import { LogoMark } from './Logo';
import { MaskControls, ScriptSwitch } from './controls';
import { isKana, personName } from './display';
import { countHidden, hiddenParts, type Masks, type Reveal } from './masks';
import { QuizBar, type Quiz } from './Quiz';
import { Ruby } from './Ruby';
import { TreeView } from './TreeView';

export type Mode = 'view' | 'quiz' | 'edit';
/** Two ways to play in quiz mode: answer questions, or turn over masked cards one by one. */
export type QuizStyle = 'ask' | 'flip';

const MODES: [Mode, string][] = [
  ['view', 'みる'],
  ['quiz', 'クイズ'],
  ['edit', 'へんしゅう'],
];

const QUIZ_STYLES: [QuizStyle, string][] = [
  ['ask', 'もんだい'],
  ['flip', 'カードめくり'],
];

function modeHint(mode: Mode, kana: boolean, flipping: boolean, masking: boolean): string {
  if (mode === 'edit') return 'カードを押すと、その人の編集・家族の追加ができます（キーボードでは矢印キーでカードを移動、Enterで開く）';
  if (masking) return 'だれかな？ カードを おして こたえを みてみよう。もう いちど おすと、その ひとから みた よびかたに かわるよ';
  if (flipping) return kana ? 'かくすものを えらんでね' : '隠すものを選んでください';
  if (mode === 'quiz')
    return kana ? 'きじゅんを かえるときは「みる」で カードを おしてね' : '基準の人を変えるときは「みる」でカードを押します';
  return kana ? 'カードを おすと、その ひとから みた よびかたに かわるよ' : 'カードを押すと、その人から見た続柄に切り替わります';
}

export function MainScreen(props: {
  file: FamilyFile;
  prefs: ViewPrefs;
  onPrefs: (patch: Partial<ViewPrefs>) => void;
  mode: Mode;
  onMode: (m: Mode) => void;
  quizStyle: QuizStyle;
  onQuizStyle: (s: QuizStyle) => void;
  /** Masks in effect while turning over cards (null when off). */
  masks: Masks;
  reveal: Reveal;
  quiz: Quiz;
  fit: { whole: boolean };
  focus: { id: string } | null;
  dispatch: (a: Action) => void;
  menuButton: { current: HTMLButtonElement | null };
  onEditPerson: (id: string) => void;
  onMenuDialog: (d: MenuDialog) => void;
  /** Given while trying the sample before consent: leaves it to make one's own family. */
  onMakeOwn?: () => void;
  onStartOver: () => void;
  onHelp: () => void;
  onAbout: () => void;
}) {
  const { file, prefs, mode, masks, reveal, quiz, dispatch } = props;
  const egoId = file.settings.egoId;
  const ego = file.persons.find((p) => p.id === egoId);
  const kana = isKana(prefs);
  const asking = mode === 'quiz' && props.quizStyle === 'ask';
  const flipping = mode === 'quiz' && props.quizStyle === 'flip';
  const toggle = (k: BoolPref) => props.onPrefs({ [k]: !prefs[k] });

  const onCardClick = (id: string) => {
    if (mode === 'edit') props.onEditPerson(id);
    else if (asking) quiz.answerCard(id);
    else dispatch({ type: 'tapCard', id, masks });
  };

  return (
    <div class="app">
      <header class="toolbar">
        <LogoMark />
        <div class="seg" role="group" aria-label="モード">
          {MODES.map(([m, label]) => (
            <button type="button" key={m} class={mode === m ? 'on' : ''} onClick={() => props.onMode(m)}>
              {label}
            </button>
          ))}
        </div>
        <ScriptSwitch script={prefs.script} onChange={(script) => props.onPrefs({ script })} />
        <span class="spacer" />
        <button type="button" class="fit-all" onClick={() => dispatch({ type: 'fitAll' })}>
          全体を表示
        </button>
        <AppMenu
          buttonRef={props.menuButton}
          prefs={prefs}
          onToggle={toggle}
          onDialog={props.onMenuDialog}
          onStartOver={props.onStartOver}
          onHelp={props.onHelp}
          onAbout={props.onAbout}
        />
      </header>
      {props.onMakeOwn && (
        <p class="trial-bar">
          見本の家族（保存されません）
          <button type="button" class="small" onClick={props.onMakeOwn}>
            自分の家系図を作る
          </button>
        </p>
      )}
      <p class="mode-hint">
        <span class="ego">
          {kana ? 'きじゅん' : '基準'}：<strong>{ego ? <Ruby text={personName(ego, prefs) || '（なまえなし）'} /> : '—'}</strong>
        </span>
        <span>{modeHint(mode, kana, flipping, !!masks)}</span>
      </p>
      <main class="stage">
        {mode === 'quiz' && (
          <div class="quiz-styles">
            <div class="seg" role="group" aria-label="クイズの種類">
              {QUIZ_STYLES.map(([s, label]) => (
                <button type="button" key={s} class={props.quizStyle === s ? 'on' : ''} aria-pressed={props.quizStyle === s} onClick={() => props.onQuizStyle(s)}>
                  {label}
                </button>
              ))}
            </div>
            {flipping && (
              <MaskControls
                kana={kana}
                name={prefs.maskName}
                kinship={prefs.maskKinship}
                onToggle={(part) => toggle(part === 'name' ? 'maskName' : 'maskKinship')}
                left={masks ? countHidden(file.persons, masks, reveal, egoId) : undefined}
                onRemask={() => dispatch({ type: 'remask' })}
              />
            )}
          </div>
        )}
        {asking && <QuizBar quiz={quiz} script={prefs.script} />}
        <TreeView
          file={file}
          prefs={prefs}
          hidden={asking ? quiz.hidden : (id) => hiddenParts(masks, reveal, egoId, id)}
          cardClass={asking ? quiz.cardClass : undefined}
          onCardClick={onCardClick}
          fitRequest={props.fit}
          focusRequest={props.focus}
        />
      </main>
    </div>
  );
}
