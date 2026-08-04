import { Button3D } from '../components/Button3D';
import { toast } from '../app/toast';
import { feedback } from '../app/feedback';
import { replay } from '../game/engine';
import { useStore } from '../game/useStore';
import { PLAYER_COLORS } from '../game/types';

interface Props {
  go: (route: string) => void;
}

export function Home({ go }: Props) {
  const { current, records } = useStore();
  const live = current ? replay(current) : null;

  return (
    <div className="screen">
      <div className="home__logo">
        <div className="home__dice" aria-hidden>
          🎲
        </div>
        <h1 className="home__title">같이 점수판</h1>
        <p className="muted">점수는 우리가 셀게. 너희는 놀아.</p>
      </div>

      {current && live && (
        <button
          type="button"
          className="panel resume"
          onClick={() => {
            feedback('tap');
            go('#/board');
          }}
        >
          <div className="row row--between">
            <span className="label" style={{ margin: 0 }}>
              이어서 하기
            </span>
            <span className="roomcode roomcode--sm">{current.code}</span>
          </div>
          <div className="resume__players">
            {current.players.map((p) => (
              <span key={p.id} className="resume__player">
                <span className="dot" style={{ background: PLAYER_COLORS[p.color % PLAYER_COLORS.length] }} />
                {p.name} <b className="num">{live.scores[p.id] ?? 0}</b>
              </span>
            ))}
          </div>
          <div className="muted">{live.round}라운드 진행 중 · 눌러서 이어 하기</div>
        </button>
      )}

      <div className="home__actions">
        <Button3D
          variant="accent"
          size="lg"
          block
          onClick={() => {
            feedback('tap');
            go('#/lobby');
          }}
        >
          🎮 방 만들기
        </Button3D>

        <Button3D
          size="lg"
          block
          onClick={() => {
            feedback('tap');
            toast('지금은 한 폰 모드예요. 코드 참여는 다음 판올림에서 열려요.');
          }}
        >
          🔑 코드로 참여
        </Button3D>
      </div>

      <div className="home__foot">
        <Button3D block onClick={() => go('#/records')}>
          📚 기록 {records.length > 0 && <span className="num">({records.length})</span>}
        </Button3D>
        <Button3D block onClick={() => go('#/settings')}>
          ⚙️ 설정
        </Button3D>
      </div>
    </div>
  );
}
