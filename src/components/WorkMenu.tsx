import React from 'react';
import {
  Search, Building2, Layers, FileSpreadsheet, PenTool, Download, ClipboardCheck,
  Receipt, Wallet, SlidersHorizontal, LayoutGrid, Zap, BarChart3, BellRing,
} from 'lucide-react';
import { useAuth } from '../services/auth';
import { HeadId } from '../services/heads';
import { ROLE_LABEL, Tab } from '../services/access';

export type Choice = { tab: Tab; head?: HeadId };

const BILL_NAME: Record<HeadId, string> = {
  property_tax: 'Property tax',
  water: 'Water bill',
  garbage: 'Garbage bill',
  sewerage: 'Sewerage bill',
  other: 'Other utility bills',
};

type Item = [Tab, string, string, React.ElementType];
const GROUPS: [string, Item[]][] = [
  ['Survey and GIS', [
    ['survey', 'Property survey', 'Map and survey properties', Building2],
    ['records', 'Property records', 'View surveyed properties', Layers],
    ['units', 'Units', 'Shops and flats in a structure', LayoutGrid],
    ['map-editor', 'Ward map', 'Draw and edit wards', PenTool],
    ['exports', 'GIS exports', 'Download map data', Download],
  ]],
  ['Assessment and revenue', [
    ['assessment', 'Assessment', 'Forms A and E', ClipboardCheck],
    ['demand', 'Demand centre', 'Generate demands', Zap],
    ['collection', 'Collection', '', Receipt],
    ['search', 'Search dues', 'By property ID or owner', Search],
    ['dues', 'Pending dues', 'View and update dues', Wallet],
    ['notices', 'Dues notices', 'Send notices to owners', BellRing],
  ]],
  ['Reports', [
    ['dashboard', 'Funds dashboard', 'Demand, collection and pending', BarChart3],
    ['reports', 'Reports and notices', 'Departmental reports', FileSpreadsheet],
  ]],
  ['Administration', [
    ['register', 'Register and bye-laws', 'Town property register', Building2],
    ['rules', 'Bill rules', 'Interest, due date and rebate', SlidersHorizontal],
    ['excel', 'Excel settings', 'Update data from a workbook', FileSpreadsheet],
  ]],
];

interface Props {
  townName: string;
  tabs: Tab[];
  bills: HeadId[];
  onChoose: (c: Choice) => void;
}

/** Home screen: one tile for each thing this login may open, and nothing else. */
export const WorkMenu: React.FC<Props> = ({ townName, tabs, bills, onChoose }) => {
  const { role, head, displayName, isSuper } = useAuth();
  const roleLine = [role ? ROLE_LABEL[role] : '', head ? BILL_NAME[head] : ''].filter(Boolean).join(', ');
  const groups = GROUPS.map(([title, items]) => ({
    title,
    tiles: items.filter(([tab]) => tabs.includes(tab)).flatMap(([tab, name, note, Icon]) =>
      tab === 'collection'
        ? bills.map((h) => ({ choice: { tab, head: h } as Choice, name: BILL_NAME[h], note: 'Take payment and print receipt', Icon }))
        : [{ choice: { tab } as Choice, name, note, Icon }]),
  })).filter((g) => g.tiles.length);

  return (
    <div className="portal portal-home">
      <header className="portal-head">
        <h1>{isSuper ? 'All urban local bodies' : townName}</h1>
        <p>Welcome, {displayName || roleLine}. Signed in as {roleLine}.</p>
      </header>
      {groups.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          <div className="portal-grid">
            {g.tiles.map(({ choice, name, note, Icon }) => (
              <button key={`${choice.tab}:${choice.head ?? ''}`} type="button" className="portal-tile" onClick={() => onChoose(choice)}>
                <Icon aria-hidden /><strong>{name}</strong><span>{note}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export { BILL_NAME };
