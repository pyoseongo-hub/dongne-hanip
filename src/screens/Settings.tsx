import { Button3D } from '../components/Button3D';
import { toast } from '../app/toast';
import { feedback } from '../app/feedback';
import * as store from '../game/store';
import { useStore } from '../game/useStore';

interface Props {
  go: (route: string) => void;
}

function Toggle({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="toggle"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
    >
      <span className="grow">
        <span className="toggle__label">{label}</span>
        <span className="muted toggle__hint">{hint}</span>
      </span>
      <span className={`toggle__track${on ? ' toggle__track--on' : ''}`}>
        <span className="toggle__knob" />
      </span>
    </button>
  );
}

export function Settings({ go }: Props) {
  const { settings, friends, records } = useStore();

  return (
    <div className="screen">
      <div className="topbar">
        <Button3D size="sm" variant="ghost" onClick={() => go('#/')} aria-label="뒤로">
          ←
        </Button3D>
        <h1>설정</h1>
      </div>

      <div className="screen__scroll">
        <div className="panel">
          <Toggle
            label="소리"
            hint="점수를 넣을 때 짧게 울려요"
            on={settings.sound}
            onChange={(v) => {
              store.updateSettings({ sound: v });
              if (v) feedback('plus');
            }}
          />
          <Toggle
            label="진동"
            hint="누를 때 손끝에 느껴져요"
            on={settings.vibrate}
            onChange={(v) => {
              store.updateSettings({ vibrate: v });
              if (v) feedback('tap', 20);
            }}
          />
          <Toggle
            label="화면 꺼짐 방지"
            hint="점수판을 보는 동안 화면을 켜 둬요"
            on={settings.keepAwake}
            onChange={(v) => store.updateSettings({ keepAwake: v })}
          />
        </div>

        <div className="panel">
          <div className="label">저장해 둔 친구 {friends.length}명</div>
          {friends.length === 0 ? (
            <p className="muted">아직 없어요. 대기실에서 저장할 수 있어요.</p>
          ) : (
            <div className="chips">
              {friends.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="chip chip--player"
                  onClick={() => {
                    store.removeFriend(f.id);
                    toast(`${f.name} 뺐어요`);
                  }}
                  aria-label={`${f.name} 빼기`}
                >
                  {f.name} ✕
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="label">기록</div>
          <p className="muted" style={{ marginTop: 0 }}>
            점수는 이 폰 안에만 있어요. 서버로 보내지 않아요.
          </p>
          <Button3D
            variant="danger"
            block
            disabled={records.length === 0}
            onClick={() => {
              if (!confirm(`지난 기록 ${records.length}판을 모두 지울까요? 되돌릴 수 없어요.`)) return;
              store.clearRecords();
              toast('기록을 지웠어요');
            }}
          >
            지난 기록 지우기
          </Button3D>
        </div>

        <p className="muted" style={{ textAlign: 'center' }}>
          같이 점수판 · 한 폰 모드
        </p>
      </div>
    </div>
  );
}
