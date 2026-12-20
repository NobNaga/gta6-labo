// Stable keys are shared by the two languages and by save backups.
export const chapterIds = ['1','2','3','4','5','postgame'] as const;
type Chapter = typeof chapterIds[number];
type Link = [article: string, ja: string, en: string];
type ChapterPlan = {
  links: [Link, Link, Link];
  reminder: [ja: string, en: string];
  detail: [ja: string, en: string];
  more: Link;
};

// Recommendations are editorial selections. A chapter never proves a mission was completed.
export const chapterPlans: Record<Chapter, ChapterPlan> = {
  '1': {
    links: [
      ['mission-chapter1-list','第1章のミッション一覧','Chapter 1 missions'],
      ['beginner-tips','序盤にやっておきたいこと','Getting started'],
      ['focus-ability','フォーカスの使い方','How to use Focus'],
    ],
    reminder: ['章末までにバルコニーで瞑想','Meditate before Chapter 1 ends'],
    detail: [
      'ジェイソンの家で瞑想に誘われたら、その場で応じましょう。第1章が終わるとバルコニーの瞑想スポットが消えるとの報告があります。',
      'Accept the invitation to meditate at Jason’s house. The balcony spot reportedly disappears at the end of Chapter 1.',
    ],
    more: ['meditation-guide','瞑想スポットと注意点','Meditation guide'],
  },
  '2': {
    links: [
      ['mission-chapter2-list','第2章のミッション一覧','Chapter 2 missions'],
      ['money-making','車を売って稼ぐ方法','Selling cars to make money'],
      ['character-switch','キャラ切り替えの解放条件','Switching characters'],
    ],
    reminder: ['モーテルのカード3枚・出版物2点','Motel · 3 cards and 2 publications'],
    detail: [
      '「Checking Out」を始める前に別のスロットに手動セーブ。カードは受付奥のトイレ・ランドリー・共用キッチン、出版物は受付と食堂を確認しましょう。',
      'Save in a separate slot before starting “Checking Out”. Check the reception bathroom, laundry and shared kitchen for cards, and reception and the dining room for publications.',
    ],
    more: ['missable-elements','取り逃しの期限を確認','Missable items and deadlines'],
  },
  '3': {
    links: [
      ['key-cloner-guide','キークローナーの入手条件','Getting the key cloner'],
      ['evergreen-cabin-guide','エバーグリーンの手がかり','Evergreen Cabin clues'],
      ['best-safes-ranking','小型銀行の解放条件と金庫','Small banks and safes'],
    ],
    reminder: ['サイドミッションでのコイン売却','Side mission · coin sale window'],
    detail: [
      'ダシティコインを売れるのは、サイドミッション「The Audacity」の進行中だけです。受注前に別のスロットに手動セーブしておきましょう。',
      'The sale window for DacityCoin is during the side mission “The Audacity”. Make a separate manual save before starting it.',
    ],
    more: ['dacity-coin-sell-timing','売却のタイミング','When to sell'],
  },
  '4': {
    links: [
      ['bank-vault-robbery','銀行の金庫室を狙う条件','Unlocking bank vaults'],
      ['best-safes-ranking','銀行・金庫の報酬を比較','Compare bank and safe payouts'],
      ['stash-bag-guide','戦利品の保管と売却','Storing and selling loot'],
    ],
    reminder: ['分岐前にヤスマニの依頼を確認','Check Yasmani’s job before branching'],
    detail: [
      '金庫室を狙うなら「VCIA Takedown」の後にヤスマニの任意ミッションを確認しましょう。先に分岐を進めると、しばらく依頼に戻れない可能性があります。',
      'For vault access, check for Yasmani’s optional job after “VCIA Takedown”. Advancing the story first may temporarily block the job.',
    ],
    more: ['missable-elements','分岐前の注意点','Before the story branch'],
  },
  '5': {
    links: [
      ['health-and-armor','体力とアーマーの準備','Health and armor'],
      ['best-weapons-ranking','武器の選び方','Choosing weapons'],
      ['missable-elements','取り逃しの最終チェック','Check for missables'],
    ],
    reminder: ['終盤のミッション前に手動セーブ','Save before the final missions'],
    detail: [
      'オートセーブの上書きに備えて、今の進行を別のスロットに残しましょう。以前のセーブに戻るときも、先に現在のデータを保存しておくと安心です。',
      'Keep a separate manual save before continuing. If you want to revisit an earlier save, save your current progress first.',
    ],
    more: ['chapter-unlocks','各章の解放条件を確認','Review chapter unlocks'],
  },
  postgame: {
    links: [
      ['collectibles-intro','収集の必要数と進め方','Collectible goals'],
      ['trophy-list','トロフィーの獲得条件','Trophy requirements'],
      ['cheat-codes','チートの入力と解放条件','Cheat codes and unlocks'],
    ],
    reminder: ['チートを使う前に手動セーブ','Save before using cheats'],
    detail: [
      'チートの使用中はセーブとトロフィー・実績の獲得ができなくなります。試す前に別のスロットに保存し、使いたいコードの個別条件も確認しましょう。',
      'Cheats disable saving and trophies or achievements for the session. Make a separate save and check the requirements for each code before using it.',
    ],
    more: ['cheat-codes','使用時の注意点','Cheat restrictions'],
  },
};
