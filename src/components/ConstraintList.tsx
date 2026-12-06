import { useState } from 'react';
import { ChevronRightIcon, PencilIcon, RotateCcwIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useStore } from '../state/store';
import type { Constraint } from '../types';
import { describeConstraint, PRIORITY_LABELS, priorityOf } from '../logic/constraints';
import { ConstraintEditor } from './ConstraintForm';
import { useConfirm } from './ConfirmDialog';
import { Hint } from './Section';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

const PRIORITY_STYLES = {
  high: 'border-destructive/30 bg-destructive/10 text-destructive',
  normal: 'border-border bg-muted text-muted-foreground',
  low: 'border-dashed border-border text-muted-foreground',
} as const;

export function PriorityBadge({ c }: { c: Constraint }) {
  const p = priorityOf(c);
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-full border px-1.5 text-xs font-medium',
        PRIORITY_STYLES[p],
      )}
      title={`優先度：${PRIORITY_LABELS[p]}`}
    >
      {PRIORITY_LABELS[p]}
    </span>
  );
}

function useNameOf() {
  const { state } = useStore();
  const names = new Map(state.students.map((s) => [s.id, s.name]));
  return (id: string) => names.get(id) ?? '(不明)';
}

export function ConstraintList() {
  const { state, dispatch } = useStore();
  const nameOf = useNameOf();
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      {state.constraints.length === 0 ? (
        <Hint>個別の条件はまだありません。</Hint>
      ) : (
        <ul className="flex flex-col divide-y overflow-hidden rounded-lg border">
          {state.constraints.map((c) =>
            editingId === c.id ? (
              <li key={c.id} className="bg-muted/40 p-3">
                <ConstraintEditor
                  initial={c}
                  onSubmit={(next) => {
                    dispatch({ type: 'updateConstraint', constraint: next });
                    setEditingId(null);
                  }}
                  onCancel={() => setEditingId(null)}
                />
              </li>
            ) : (
              <li key={c.id} className="flex items-center gap-1 py-1 pr-1.5 pl-2 text-sm">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-0.5 text-left outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
                  title="クリックして編集"
                  onClick={() => setEditingId(c.id)}
                >
                  <PriorityBadge c={c} />
                  <span>{describeConstraint(c, nameOf)}</span>
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground"
                  aria-label="この条件を編集"
                  title="編集"
                  onClick={() => setEditingId(c.id)}
                >
                  <PencilIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="この条件を削除"
                  title="削除（ゴミ箱から戻せます）"
                  onClick={() => {
                    if (editingId === c.id) setEditingId(null);
                    dispatch({ type: 'removeConstraint', id: c.id });
                  }}
                >
                  <Trash2Icon />
                </Button>
              </li>
            ),
          )}
        </ul>
      )}
      <ConstraintTrash />
    </div>
  );
}

/** 削除した条件の一覧。元に戻すか、完全に削除できる */
function ConstraintTrash() {
  const { state, dispatch } = useStore();
  const nameOf = useNameOf();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const count = state.trash.length;

  if (count === 0) {
    return (
      <p className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
        <Trash2Icon className="size-3.5" />
        ゴミ箱は空です
      </p>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="group flex items-center gap-1.5 rounded-md px-1 py-0.5 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <ChevronRightIcon className="size-3.5 transition-transform duration-200 group-data-[state=open]:rotate-90" />
        <Trash2Icon className="size-3.5" />
        ゴミ箱（{count}件）
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-2 flex flex-col gap-2">
          <ul className="flex flex-col divide-y overflow-hidden rounded-lg border border-dashed">
            {state.trash.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-1 py-1 pr-1.5 pl-3 text-sm text-muted-foreground"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <PriorityBadge c={c} />
                  <span className="line-through decoration-muted-foreground/50">
                    {describeConstraint(c, nameOf)}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="この条件を元に戻す"
                  title="元に戻す"
                  onClick={() => dispatch({ type: 'restoreConstraint', id: c.id })}
                >
                  <RotateCcwIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="hover:text-destructive"
                  aria-label="この条件を完全に削除"
                  title="完全に削除"
                  onClick={() => dispatch({ type: 'deleteFromTrash', id: c.id })}
                >
                  <XIcon />
                </Button>
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            size="xs"
            className="self-end text-muted-foreground hover:text-destructive"
            onClick={async () => {
              const ok = await confirm({
                title: 'ゴミ箱を空にしますか？',
                description: `削除した条件 ${count}件 を完全に削除します。元に戻せません。`,
                confirmText: '空にする',
                destructive: true,
              });
              if (ok) dispatch({ type: 'emptyTrash' });
            }}
          >
            ゴミ箱を空にする
          </Button>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
