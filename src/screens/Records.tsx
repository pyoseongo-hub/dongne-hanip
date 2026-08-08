import { Button3D } from '../components/Button3D';
import { useStore } from '../game/useStore';
import * as store from '../game/store';
import { formatDate } from '../game/engine';

interface Props {
  go: (route: string) => void;
}

/** 기록 — 지난 게임과 사람별 누적 승수. */
export function Records({ go }: Props) {
  const { records } = useStore();
  const wins = store.winCounts();

  return (
    <div className="screen">
      <div className="topbar">
        <Button3D size="sm" variant="ghost" onClick={() => go('#/')} aria-label="뒤로">
          ←
        </Button3D>
        <h1>기록</h1>
      </div>

      <div className="screen__scroll">
        {records.length === 0 ? (
          <p className="empty">
            아직 끝낸 판이 없어요.
            <br />한 판 끝내면 여기에 쌓여요.
          </p>
        ) : (
          <>
            <div className="panel">
              <div className="label">누가 많이 이겼나</div>
              <table className="wins">
                <thead>
                  <tr>
                    <th>이름</th>
                    <th>판</th>
                    <th>승</th>
                    <th>최고점</th>
                  </tr>
                </thead>
                <tbody>
                  {wins.map((w) => (
                    <tr key={w.name}>
                      <td>
                        <b>{w.name}</b>
                      </td>
                      <td className="num">{w.games}</td>
                      <td className="num wins__win">{w.wins}</td>
                      <td className="num">{w.best === null ? '—' : w.best}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="label" style={{ marginLeft: 4 }}>
              지난 게임 {records.length}판
            </div>
            {records.map((rec) => {
              const champs = rec.ranking.filter((r) => r.rank === 1);
              return (
                <div key={rec.id} className="panel record">
                  <div className="row row--between">
                    <span className="roomcode roomcode--sm">{rec.code}</span>
                    <span className="muted">{formatDate(rec.endedAt)}</span>
                  </div>
                  <div className="record__champ">
                    🥇 {champs.map((c) => c.name).join(', ')}{' '}
                    <span className="num">{champs[0]?.score ?? 0}점</span>
                  </div>
                  <div className="muted">
                    {rec.players.length}명 · {rec.rounds}라운드
                    {rec.target ? ` · 목표 ${rec.target}점` : ''}
                  </div>
                  <div className="record__rows">
                    {rec.ranking.map((r) => (
                      <span key={r.playerId} className="record__row">
                        {r.name} <b className="num">{r.score}</b>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
