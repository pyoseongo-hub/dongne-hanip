import { useState } from 'react';
import { Sheet } from './Sheet';
import { Button3D } from './Button3D';

interface Props {
  name: string;
  onClose: () => void;
  onSave: (name: string) => void;
}

/** 판을 하는 중에 이름을 고친다. 점수·기록은 그대로 두고 이름만 바뀐다. */
export function RenameSheet({ name, onClose, onSave }: Props) {
  const [text, setText] = useState(name);
  const trimmed = text.trim();

  const save = () => {
    if (!trimmed) return;
    onSave(trimmed);
    onClose();
  };

  return (
    <Sheet title="이름 고치기" onClose={onClose}>
      <input
        className="input"
        style={{ width: '100%' }}
        value={text}
        maxLength={8}
        autoFocus
        aria-label="바꿀 이름"
        data-rename-input
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
        }}
      />
      <p className="muted" style={{ margin: '10px 0 0' }}>
        점수와 지금까지 적은 기록은 그대로 있어요.
      </p>
      <Button3D variant="accent" size="lg" block disabled={!trimmed} onClick={save}>
        바꾸기
      </Button3D>
    </Sheet>
  );
}
