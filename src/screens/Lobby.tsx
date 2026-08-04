import { useMemo, useState } from 'react';
import { Button3D } from '../components/Button3D';
import { toast } from '../app/toast';
import { feedback } from '../app/feedback';
import * as store from '../game/store';
import { useStore } from '../game/useStore';
import { MAX_PLAYERS, PLAYER_COLORS } from '../game/types';

interface Props {
  go: (route: string) => void;
}

const TARGETS = [10, 30, 50, 100];

/** 대기실 — 방 코드를 띄우고, 누가 하는지 모은다. */
export function Lobby({ go }: Props) {
  const { friends } = useStore();
  const [code] = useState(() => store.makeRoomCode());
  const [names, setNames] = useState<string[]>(['', '']);
  const [target, setTarget] = useState<number | null>(null);
  const [typed, setTyped] = useState('');

  const filled = names.map((n) => n.trim()).filter(Boolean);
  const suggestions = useMemo(
    () => friends.filter((f) => !filled.includes(f.name)).slice(0, 10),
    [friends, filled]
  );

  const addName = (name: string) => {
    setNames((list) => {
      const blank = list.findIndex((n) => !n.trim());
      if (blank >= 0) {
        const next = [...list];
        next[blank] = name;
        return next;
      }
      if (list.length >= MAX_PLAYERS) {
        toast(`최대 ${MAX_PLAYERS}명까지예요`);
        return list;
      }
      return [...list, name];
    });
  };

  const start = () => {
    if (filled.length < 2) {
      toast('두 명부터 시작할 수 있어요');
      return;
    }
    if (new Set(filled).size !== filled.length) {
      toast('같은 이름이 두 번 있어요');
      return;
    }
    feedback('turn');
    store.createRoom(filled, target, code);
    go('#/board');
  };

  return (
    <div className="screen">
      <div className="topbar">
        <Button3D size="sm" variant="ghost" onClick={() => go('#/')} aria-label="뒤로">
          ←
        </Button3D>
        <h1>대기실</h1>
      </div>

      <div className="screen__scroll">
        <div className="panel lobby__code">
          <div className="label">방 코드</div>
          <div className="roomcode">{code}</div>
          <p className="muted" style={{ textAlign: 'center', margin: '6px 0 0' }}>
            지금은 이 폰 하나로 적어요. 친구 폰 연결은 다음 판올림에서.
          </p>
        </div>

        <div className="panel">
          <div className="label">누가 하나요? (최대 {MAX_PLAYERS}명)</div>
          {names.map((name, i) => (
            <div key={i} className="lobby__line">
              <span className="dot" style={{ background: PLAYER_COLORS[i % PLAYER_COLORS.length] }} />
              <input
                className="input grow"
                value={name}
                placeholder={`${i + 1}번`}
                maxLength={8}
                aria-label={`${i + 1}번 이름`}
                data-name-index={i}
                onChange={(e) =>
                  setNames((list) => list.map((n, at) => (at === i ? e.target.value : n)))
                }
              />
              <Button3D
                size="sm"
                variant="ghost"
                aria-label={`${i + 1}번 빼기`}
                disabled={names.length <= 2}
                onClick={() => setNames((list) => list.filter((_, at) => at !== i))}
              >
                ✕
              </Button3D>
            </div>
          ))}

          <Button3D block disabled={names.length >= MAX_PLAYERS} onClick={() => setNames((l) => [...l, ''])}>
            ＋ 자리 늘리기
          </Button3D>

          <div className="label" style={{ marginTop: 16 }}>
            자주 하는 친구
          </div>
          <div className="chips">
            {suggestions.map((f) => (
              <button
                key={f.id}
                type="button"
                className="chip chip--player"
                data-friend={f.name}
                onClick={() => {
                  feedback('tap', 6);
                  addName(f.name);
                }}
              >
                ＋ {f.name}
              </button>
            ))}
            {suggestions.length === 0 && <span className="muted">한 판 하고 나면 여기에 쌓여요.</span>}
          </div>

          <div className="row" style={{ marginTop: 12 }}>
            <input
              className="input grow"
              placeholder="친구 이름 저장"
              value={typed}
              maxLength={8}
              aria-label="친구 이름 저장"
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                const result = store.addFriend(typed);
                if (!result.ok) toast(result.reason === 'duplicate' ? '이미 있어요' : '이름을 적어 주세요');
                else setTyped('');
              }}
            />
            <Button3D
              onClick={() => {
                const result = store.addFriend(typed);
                if (!result.ok) toast(result.reason === 'duplicate' ? '이미 있어요' : '이름을 적어 주세요');
                else {
                  setTyped('');
                  toast('저장했어요');
                }
              }}
            >
              저장
            </Button3D>
          </div>
        </div>

        <div className="panel">
          <div className="label">목표 점수</div>
          <div className="chips">
            {TARGETS.map((t) => (
              <button
                key={t}
                type="button"
                className="chip num"
                aria-pressed={target === t}
                data-target={t}
                onClick={() => {
                  feedback('tap', 6);
                  setTarget((cur) => (cur === t ? null : t));
                }}
              >
                {t}점
              </button>
            ))}
            <button
              type="button"
              className="chip"
              aria-pressed={target === null}
              onClick={() => setTarget(null)}
            >
              끝까지
            </button>
          </div>
          <p className="muted" style={{ margin: '10px 0 0' }}>
            {target ? `${target}점에 닿으면 결과 화면이 열려요.` : '목표 없이 계속 적어요.'}
          </p>
        </div>
      </div>

      <Button3D variant="accent" size="lg" block onClick={start}>
        시작!
      </Button3D>
    </div>
  );
}
