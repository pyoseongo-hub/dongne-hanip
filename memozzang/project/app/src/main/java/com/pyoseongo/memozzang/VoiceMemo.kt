package com.pyoseongo.memozzang

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import java.io.File

/**
 * 음성 메모 — **녹음은 우리가 하지 않는다.**
 *
 * 폰에 이미 있는 녹음 앱을 열어 주고, 그 앱이 만든 파일만 받아 온다.
 * 그래서 `RECORD_AUDIO` 권한이 **하나도 필요 없다.** 녹음 권한은 녹음 앱이 갖고 있다.
 * 앱의 "수집하는 데이터 없음" 신고도 그대로 유지된다.
 *
 * 받아 온 파일은 곧바로 **앱 전용 폴더(filesDir)** 로 복사한다. 두 가지 이유다.
 * - 녹음 앱이 준 URI 권한은 **잠깐만** 살아 있다. 그대로 두면 나중에 재생이 안 된다.
 * - 앱 전용 폴더는 어떤 저장소 권한도 필요 없고, 앱을 지우면 같이 지워진다.
 */
object VoiceMemo {

    private const val DIR = "voice"

    /**
     * 녹음 앱이 있는지 본다.
     *
     * ⚠️ API 30+ 는 패키지 가시성 제한이 있어, 매니페스트에 `<queries>` 로
     * 이 액션을 선언해 두지 않으면 **녹음 앱이 있어도 없다고 나온다.**
     */
    fun isRecorderAvailable(ctx: Context): Boolean =
        recordIntent().resolveActivity(ctx.packageManager) != null

    fun recordIntent(): Intent = Intent(MediaStore.Audio.Media.RECORD_SOUND_ACTION)

    private fun dir(ctx: Context): File = File(ctx.filesDir, DIR).apply { mkdirs() }

    fun file(ctx: Context, name: String): File = File(dir(ctx), name)

    fun exists(ctx: Context, name: String?): Boolean =
        !name.isNullOrEmpty() && file(ctx, name).exists()

    /**
     * 녹음 앱이 돌려준 URI를 앱 전용 폴더로 복사한다.
     *
     * URI 권한이 살아 있는 동안(= 결과를 받은 그 자리에서) 불러야 한다.
     * @return 저장된 파일 이름. 실패하면 null.
     */
    fun copyIn(ctx: Context, uri: Uri, stamp: Long): String? = runCatching {
        // 확장자는 녹음 앱마다 다르다(m4a·amr·3gp·ogg…). MIME 으로 알아낸다.
        val ext = ctx.contentResolver.getType(uri)
            ?.let { MimeTypeMap.getSingleton().getExtensionFromMimeType(it) }
            ?: "m4a"
        val name = "voice_$stamp.$ext"
        val out = file(ctx, name)
        ctx.contentResolver.openInputStream(uri).use { input ->
            requireNotNull(input) { "녹음 파일을 열 수 없다" }
            out.outputStream().use { input.copyTo(it) }
        }
        // 빈 파일이면 실패로 본다
        if (out.length() == 0L) {
            out.delete()
            error("녹음 파일이 비어 있다")
        }
        name
    }.getOrNull()

    fun delete(ctx: Context, name: String?) {
        if (name.isNullOrEmpty()) return
        runCatching { file(ctx, name).delete() }
    }

    /**
     * 메모에 붙어 있지 않은 녹음 파일을 지운다.
     *
     * 메모를 지우는 길이 여럿이라(편집창 삭제·저장 형식 손상 등) 파일만 남을 수 있다.
     * 남은 파일은 눈에 안 보이면서 용량만 먹으므로 주기적으로 훑는다.
     */
    fun purgeOrphans(ctx: Context) {
        runCatching {
            val used = MemoStore.load(ctx).mapNotNull { it.voice }.toSet()
            dir(ctx).listFiles()?.forEach { f ->
                if (f.name !in used) f.delete()
            }
        }
    }
}
