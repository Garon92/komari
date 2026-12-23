/** Papers that open over the picture: pause, help, the rack and room for a card of a new villain. */
import type { Save } from '../core/storage';
import type { Swatter } from '../game/swatters';
import { h } from '../kit/dom';
import { ICON, type GameUi, type Sheet, type SheetAction } from '../kit/game/ui';
import { icon, type IconId } from './icons';
import { rack } from './rack';

export type PauseAnswer = 'go' | 'again' | 'settings' | 'help' | 'quit' | 'done';

export function pauseSheet(ui: GameUi, o: { tip: string; calm: boolean }): Sheet<PauseAnswer> {
  const actions: SheetAction<PauseAnswer>[] = [
    { label: 'Pokračovat', value: 'go', kind: 'main', icon: ICON.play },
    ...(o.calm ? [{ label: 'Pro dnešek stačí', value: 'done', icon: ICON.check } as const] : [{ label: 'Znovu od začátku', value: 'again', icon: ICON.again } as const]),
    { label: 'Jak se hraje', value: 'help', icon: ICON.help },
    { label: 'Nastavení', value: 'settings', icon: ICON.gear },
    { label: 'Odejít', value: 'quit', icon: ICON.home, sound: 'back' },
  ];
  return ui.sheet<PauseAnswer>({ title: 'Pauza', className: 'gk-sheet--pause', dismiss: 'go', body: h('p', { class: 'cap' }, o.tip), actions });
}

const HELP = (touch: boolean): readonly { icon: IconId; two?: IconId; title: string; text: string }[] => [
  { icon: 's-placacka', two: 'komar', title: 'Plácni', text: touch ? 'Ťukni na komára. Ve vzduchu je to potichu.' : 'Klikni na komára. Ve vzduchu je to potichu.' },
  { icon: 'polstar', title: 'Poslouchej tátu', text: 'Když chrápe, skoro nic neslyší. To je tvoje chvíle!' },
  { icon: 'hrnec', title: 'Pozor na rámus', text: 'Hrnce zvoní, vázy padají. Plný proužek tátu vzbudí.' },
  { icon: 'boule', title: 'Odežeň', text: touch ? 'Komár na tátovi? Přejeď přes něj prstem.' : 'Komár na tátovi? Zatřes nad ním myší nebo klikni pravým tlačítkem.' },
  { icon: 'oko', title: 'Ani hnout', text: 'Když táta otevře oko, nehýbej se, dokud ho nezavře.' },
  { icon: 'darek', two: 'zlatak', title: 'Dárky', text: 'Zlatý komár upustí dárek. Chyť ho dřív, než spadne.' },
];

export function helpSheet(ui: GameUi, touch: boolean): Sheet<string> {
  const key = (k: string) => h('kbd', null, k);
  return ui.sheet({
    title: 'Jak se hraje', className: 'gk-sheet--help', dismiss: 'x', close: true,
    body: h(
      'div', { class: 'help' },
      ...HELP(touch).map((x) => h('div', { class: 'help__item' }, h('span', { class: 'help__pic' }, icon(x.icon), x.two ? icon(x.two, 'ico--two') : null), h('span', null, h('b', null, x.title), h('small', null, x.text)))),
      h('div', { class: 'help__keys' }, h('b', null, 'Ve dvou'), h('p', null, 'Jeden myší nebo prstem, druhý klávesnicí: míří ', key('W'), key('A'), key('S'), key('D'), ', plácá ', key('mezerník'), ' a odhání ', key('E'), '. Nebo šipkami, ', key('Enter'), ' a ', key('Shift'), '. Ovladače fungují taky.')),
    ),
    actions: [{ label: 'Jasně', value: 'x', kind: 'main' }],
  });
}

export function rackSheet(ui: GameUi, save: Save, picked: (s: Swatter) => void): Sheet<string> {
  const sheet = ui.sheet({
    title: 'Co do ruky?', className: 'gk-sheet--rack', dismiss: 'x', close: true,
    body: rack(save, picked),
    actions: [{ label: 'Tuhle', value: 'x', kind: 'main' }],
  });
  return sheet;
}
