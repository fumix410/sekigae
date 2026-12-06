import { useState } from 'react';
import { CheckIcon, PlusIcon } from 'lucide-react';
import { newId, useStore } from '../state/store';
import type { Constraint, ConstraintType, Priority } from '../types';
import { enabledSeats, seatLabel } from '../logic/geometry';
import { PRIORITIES, PRIORITY_LABELS } from '../logic/constraints';
import { Hint } from './Section';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const TYPE_LABELS: Record<ConstraintType, string> = {
  notAdjacent: '2人を隣にしない',
  apart: '2人を離す',
  together: '2人を左右の隣にする',
  frontRows: '前の方の席にする',
  fixedSeat: '席を固定する',
};

const PAIR_TYPES: ConstraintType[] = ['notAdjacent', 'apart', 'together'];

interface EditorProps {
  /** 編集する条件。省略すると新規追加 */
  initial?: Constraint;
  onSubmit: (c: Constraint) => void;
  onCancel?: () => void;
  className?: string;
}

/** 条件の入力欄。新規追加と既存の条件の編集で共用する */
export function ConstraintEditor({ initial, onSubmit, onCancel, className }: EditorProps) {
  const { state } = useStore();
  const [type, setType] = useState<ConstraintType>(initial?.type ?? 'notAdjacent');
  const [a, setA] = useState(initial?.a ?? '');
  const [b, setB] = useState(initial && 'b' in initial ? initial.b : '');
  const [diagonal, setDiagonal] = useState(initial?.type === 'notAdjacent' ? initial.diagonal : true);
  const [gap, setGap] = useState(initial?.type === 'apart' ? initial.gap : 2);
  const [rows, setRows] = useState(initial?.type === 'frontRows' ? initial.rows : 1);
  const [seat, setSeat] = useState(initial?.type === 'fixedSeat' ? initial.seat : '');
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'normal');
  const [error, setError] = useState('');

  const isPair = PAIR_TYPES.includes(type);
  const seats = enabledSeats(state.layout);
  const editing = initial !== undefined;

  const submit = () => {
    if (!a || (isPair && !b) || (type === 'fixedSeat' && !seat)) {
      setError('生徒（と席）を選んでください');
      return;
    }
    if (isPair && a === b) {
      setError('違う2人を選んでください');
      return;
    }
    const base = { id: initial?.id ?? newId(), priority };
    let c: Constraint;
    switch (type) {
      case 'notAdjacent':
        c = { ...base, type, a, b, diagonal };
        break;
      case 'apart':
        c = { ...base, type, a, b, gap };
        break;
      case 'together':
        c = { ...base, type, a, b };
        break;
      case 'frontRows':
        c = { ...base, type, a, rows };
        break;
      case 'fixedSeat':
        c = { ...base, type, a, seat };
        break;
    }
    onSubmit(c);
    setError('');
    if (!editing) {
      setA('');
      setB('');
    }
  };

  const studentSelect = (value: string, onChange: (v: string) => void, label: string) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full bg-background">
        <SelectValue placeholder={`${label}を選ぶ`} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {state.students.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <Select value={type} onValueChange={(v) => setType(v as ConstraintType)}>
        <SelectTrigger aria-label="条件の種類" className="w-full bg-background">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {(Object.keys(TYPE_LABELS) as ConstraintType[]).map((t) => (
            <SelectItem key={t} value={t}>
              {TYPE_LABELS[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className={isPair ? 'grid grid-cols-2 gap-2' : 'grid'}>
        {studentSelect(a, setA, isPair ? '1人目' : '生徒')}
        {isPair && studentSelect(b, setB, '2人目')}
      </div>

      {type === 'notAdjacent' && (
        <Label className="font-normal">
          <Checkbox checked={diagonal} onCheckedChange={(v) => setDiagonal(v === true)} />
          斜めも隣とみなす
        </Label>
      )}
      {type === 'apart' && (
        <div className="flex items-center gap-2 text-sm">
          間に
          <Input
            type="number"
            min={1}
            max={10}
            value={gap}
            className="w-16 bg-background"
            aria-label="あける席の数"
            onChange={(e) => setGap(Math.max(1, e.target.valueAsNumber || 1))}
          />
          席以上あける
        </div>
      )}
      {type === 'frontRows' && (
        <div className="flex items-center gap-2 text-sm">
          前から
          <Input
            type="number"
            min={1}
            max={state.layout.rows}
            value={rows}
            className="w-16 bg-background"
            aria-label="前から何番目以内"
            onChange={(e) => setRows(Math.max(1, e.target.valueAsNumber || 1))}
          />
          番目以内
        </div>
      )}
      {type === 'fixedSeat' && (
        <Select value={seat} onValueChange={setSeat}>
          <SelectTrigger aria-label="席" className="w-full bg-background">
            <SelectValue placeholder="席を選ぶ" />
          </SelectTrigger>
          <SelectContent position="popper" className="max-h-72">
            {seats.map((k) => (
              <SelectItem key={k} value={k}>
                {seatLabel(k)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className="flex items-center gap-2 text-sm">
        <span id={`${initial?.id ?? 'new'}-priority`}>優先度</span>
        <div
          role="radiogroup"
          aria-labelledby={`${initial?.id ?? 'new'}-priority`}
          className="inline-flex rounded-lg border bg-background p-0.5"
        >
          {PRIORITIES.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={priority === p}
              onClick={() => setPriority(p)}
              className={cn(
                'rounded-md px-3 py-0.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                priority === p ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
              )}
            >
              {PRIORITY_LABELS[p]}
            </button>
          ))}
        </div>
      </div>
      <Hint>すべての条件を守れないときは、優先度の低い条件から破ります。</Hint>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button onClick={submit}>
          {editing ? <CheckIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
          {editing ? '保存' : '追加'}
        </Button>
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            キャンセル
          </Button>
        )}
      </div>
    </div>
  );
}

export function ConstraintForm() {
  const { state, dispatch } = useStore();

  if (state.students.length === 0) {
    return <Hint>名簿を登録すると、生徒ごとの条件を追加できます。</Hint>;
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-dashed bg-muted/40 p-3">
      <h3 className="text-sm font-semibold">条件を追加</h3>
      <ConstraintEditor onSubmit={(c) => dispatch({ type: 'addConstraint', constraint: c })} />
    </div>
  );
}
