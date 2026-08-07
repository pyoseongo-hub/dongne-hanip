package com.pyoseongo.memozzang

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Toast

/**
 * 녹음을 메모에 붙이기 위한 **보이지 않는 중간 화면.**
 *
 * 왜 액티비티가 필요한가: 메모 편집창은 [OverlayService] 안에서 뜨는데,
 * **서비스는 다른 앱의 결과(액티비티 result)를 받을 수 없다.**
 * 그래서 이 투명한 액티비티가 녹음 앱을 대신 열고, 결과만 받아 저장한 뒤 곧바로 사라진다.
 * 사용자 눈에는 "메모 편집창 → 녹음 앱 → 메모"로만 보인다.
 */
class VoiceAttachActivity : Activity() {

    companion object {
        const val EXTRA_INDEX = "memo_index"
        private const val REQ_RECORD = 100

        fun intentFor(ctx: android.content.Context, memoIndex: Int): Intent =
            Intent(ctx, VoiceAttachActivity::class.java)
                .putExtra(EXTRA_INDEX, memoIndex)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    private var memoIndex = -1

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        memoIndex = intent.getIntExtra(EXTRA_INDEX, -1)

        if (!VoiceMemo.isRecorderAvailable(this)) {
            Toast.makeText(this, Lang.s(this, "voice_no_app"), Toast.LENGTH_LONG).show()
            finish()
            return
        }

        // 화면 회전 등으로 다시 만들어졌다면 녹음 앱을 두 번 띄우지 않는다
        if (savedInstanceState == null) {
            @Suppress("DEPRECATION")
            startActivityForResult(VoiceMemo.recordIntent(), REQ_RECORD)
        }
    }

    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQ_RECORD) {
            finish(); return
        }

        val uri = data?.data
        if (resultCode != RESULT_OK || uri == null) {
            // 사용자가 그냥 뒤로 나온 경우가 대부분이라 조용히 끝낸다
            finish(); return
        }

        // URI 권한이 살아 있는 지금 곧바로 복사해 둬야 나중에 재생할 수 있다
        val saved = VoiceMemo.copyIn(this, uri, System.currentTimeMillis())
        if (saved == null) {
            Toast.makeText(this, Lang.s(this, "voice_failed"), Toast.LENGTH_LONG).show()
            finish(); return
        }

        val memos = MemoStore.load(this)
        if (memoIndex !in memos.indices) {
            // 붙일 메모가 사라졌다면(그 사이 삭제 등) 파일만 남기지 않는다
            VoiceMemo.delete(this, saved)
            Toast.makeText(this, Lang.s(this, "voice_failed"), Toast.LENGTH_LONG).show()
            finish(); return
        }

        // 이미 녹음이 붙어 있었다면 옛 파일은 지운다
        VoiceMemo.delete(this, memos[memoIndex].voice)
        memos[memoIndex].voice = saved
        MemoStore.save(this, memos)

        // 오버레이가 떠 있으면 다시 그리게 한다
        MemoStore.onExternalChange?.invoke()

        Toast.makeText(this, Lang.s(this, "voice_saved"), Toast.LENGTH_SHORT).show()
        finish()
    }
}
