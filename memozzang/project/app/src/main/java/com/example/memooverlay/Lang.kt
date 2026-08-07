package com.example.memooverlay

import android.content.Context

object Lang {
    // 14개 언어 코드
    const val KO="ko"; const val EN="en"; const val JA="ja"; const val ZH="zh"
    const val ES="es"; const val FR="fr"; const val DE="de"; const val RU="ru"
    const val PT="pt"; const val VI="vi"; const val TH="th"; const val ID="id"
    const val HI="hi"; const val AR="ar"

    val codes = listOf(KO, EN, JA, ZH, ES, FR, DE, RU, PT, VI, TH, ID, HI, AR)
    val names = listOf(
        "한국어", "English", "日本語", "中文", "Español", "Français", "Deutsch",
        "Русский", "Português", "Tiếng Việt", "ไทย", "Bahasa Indonesia", "हिन्दी", "العربية"
    )

    private val strings: Map<String, Map<String, String>> = mapOf(
        "app_title" to mapOf(
            KO to "메모짱", EN to "MemoZzang", JA to "メモちゃん", ZH to "便签酱",
            ES to "MemoZzang", FR to "MemoZzang", DE to "MemoZzang",
            RU to "MemoZzang", PT to "MemoZzang", VI to "MemoZzang",
            TH to "MemoZzang", ID to "MemoZzang", HI to "MemoZzang", AR to "MemoZzang"
        ),
        "desc" to mapOf(
            KO to "화면 전체에 투명 메모를 띄웁니다.\n\n• 통과 모드: 메모가 보여도 앱 아이콘 터치 가능\n• 편집 모드: 구석 ✏️ 버튼 → 메모 이동/수정\n• 종료: 구석 버튼 길게 누르기",
            EN to "Shows transparent memos over the whole screen.\n\n• Pass mode: touch apps through the memo\n• Edit mode: tap corner ✏️ to move/edit\n• Exit: long-press the corner button",
            JA to "画面全体に透明メモを表示します。\n\n• 通過モード: メモ越しにアプリをタッチ可能\n• 編集モード: 隅の✏️ボタン → 移動/編集\n• 終了: 隅のボタンを長押し",
            ZH to "在整个屏幕上显示透明便签。\n\n• 穿透模式: 便签下方的应用可正常点击\n• 编辑模式: 点角落✏️按钮移动/编辑\n• 退出: 长按角落按钮",
            ES to "Muestra notas transparentes en toda la pantalla.\n\n• Modo paso: toca las apps a través de la nota\n• Modo edición: toca ✏️ en la esquina\n• Salir: mantén pulsado el botón",
            FR to "Affiche des mémos transparents sur tout l'écran.\n\n• Mode passage : touchez les apps à travers le mémo\n• Mode édition : touchez ✏️ dans le coin\n• Quitter : appui long sur le bouton",
            DE to "Zeigt transparente Notizen über den ganzen Bildschirm.\n\n• Durchlassmodus: Apps durch die Notiz berühren\n• Bearbeitungsmodus: ✏️ in der Ecke tippen\n• Beenden: Knopf lange drücken",
            RU to "Показывает прозрачные заметки на весь экран.\n\n• Режим пропуска: касайтесь приложений сквозь заметку\n• Режим правки: нажмите ✏️ в углу\n• Выход: долгое нажатие кнопки",
            PT to "Mostra notas transparentes em toda a tela.\n\n• Modo passagem: toque nos apps através da nota\n• Modo edição: toque ✏️ no canto\n• Sair: pressione e segure o botão",
            VI to "Hiển thị ghi chú trong suốt trên toàn màn hình.\n\n• Chế độ xuyên: chạm ứng dụng qua ghi chú\n• Chế độ sửa: chạm ✏️ ở góc\n• Thoát: nhấn giữ nút góc",
            TH to "แสดงบันทึกโปร่งใสทั่วทั้งหน้าจอ\n\n• โหมดทะลุ: แตะแอปผ่านบันทึกได้\n• โหมดแก้ไข: แตะ ✏️ ที่มุม\n• ออก: กดปุ่มมุมค้างไว้",
            ID to "Menampilkan catatan transparan di seluruh layar.\n\n• Mode tembus: sentuh aplikasi melalui catatan\n• Mode edit: ketuk ✏️ di sudut\n• Keluar: tekan lama tombol sudut",
            HI to "पूरी स्क्रीन पर पारदर्शी मेमो दिखाता है।\n\n• पास मोड: मेमो के आर-पार ऐप छुएं\n• एडिट मोड: कोने का ✏️ दबाएं\n• बंद करें: बटन देर तक दबाएं",
            AR to "يعرض مذكرات شفافة على كامل الشاشة.\n\n• وضع المرور: المس التطبيقات عبر المذكرة\n• وضع التحرير: اضغط ✏️ في الزاوية\n• الخروج: اضغط مطولاً على الزر"
        ),
        "desc_main" to mapOf(
            KO to "화면 전체, 원하는 위치에\n메모를 생성합니다",
            EN to "Create memos anywhere\non your whole screen",
            JA to "画面全体、好きな位置に\nメモを作成します",
            ZH to "在整个屏幕的任意位置\n创建便签",
            ES to "Crea notas en cualquier\nlugar de la pantalla",
            FR to "Créez des mémos n'importe\noù sur l'écran",
            DE to "Notizen überall auf dem\nBildschirm erstellen",
            RU to "Создавайте заметки в любом\nместе экрана",
            PT to "Crie notas em qualquer\nlugar da tela",
            VI to "Tạo ghi chú ở bất kỳ đâu\ntrên màn hình",
            TH to "สร้างบันทึกได้ทุกที่\nบนหน้าจอ",
            ID to "Buat catatan di mana saja\ndi layar",
            HI to "पूरी स्क्रीन पर कहीं भी\nमेमो बनाएं",
            AR to "أنشئ مذكرات في أي مكان\nعلى الشاشة"
        ),
        "desc_red" to mapOf(
            KO to "빨간 원 터치 = 편집 모드", EN to "Tap red circle = Edit mode",
            JA to "赤い円タップ = 編集モード", ZH to "点红圆 = 编辑模式",
            ES to "Círculo rojo = Editar", FR to "Cercle rouge = Édition",
            DE to "Roter Kreis = Bearbeiten", RU to "Красный круг = Правка",
            PT to "Círculo vermelho = Editar", VI to "Chạm vòng đỏ = Chỉnh sửa",
            TH to "แตะวงกลมแดง = โหมดแก้ไข", ID to "Ketuk lingkaran merah = Edit",
            HI to "लाल गोला = एडिट मोड", AR to "الدائرة الحمراء = التحرير"
        ),
        "desc_red2" to mapOf(
            KO to "메모 생성 · 이동 · 수정", EN to "Create · Move · Edit memos",
            JA to "メモ作成・移動・修正", ZH to "创建·移动·修改便签",
            ES to "Crear · Mover · Editar", FR to "Créer · Déplacer · Modifier",
            DE to "Erstellen · Verschieben · Ändern", RU to "Создать · Двигать · Менять",
            PT to "Criar · Mover · Editar", VI to "Tạo · Di chuyển · Sửa",
            TH to "สร้าง · ย้าย · แก้ไข", ID to "Buat · Pindah · Ubah",
            HI to "बनाएं · हिलाएं · बदलें", AR to "إنشاء · نقل · تعديل"
        ),
        "desc_green" to mapOf(
            KO to "다시 터치 → 초록 = 활성화\n(앱 아이콘 터치 가능)",
            EN to "Tap again → Green = Active\n(apps touchable)",
            JA to "再タップ → 緑 = 有効\n(アプリをタッチ可能)",
            ZH to "再点 → 绿 = 激活\n(可点击应用)",
            ES to "Toca de nuevo → Verde = Activo\n(apps táctiles)",
            FR to "Retouchez → Vert = Actif\n(applis accessibles)",
            DE to "Erneut tippen → Grün = Aktiv\n(Apps antippbar)",
            RU to "Ещё раз → Зелёный = Активно\n(приложения доступны)",
            PT to "Toque de novo → Verde = Ativo\n(apps tocáveis)",
            VI to "Chạm lại → Xanh = Kích hoạt\n(chạm được ứng dụng)",
            TH to "แตะอีกครั้ง → เขียว = ใช้งาน\n(แตะแอปได้)",
            ID to "Ketuk lagi → Hijau = Aktif\n(aplikasi bisa disentuh)",
            HI to "फिर दबाएं → हरा = सक्रिय\n(ऐप्स छू सकते हैं)",
            AR to "اضغط مجدداً → أخضر = مفعّل\n(التطبيقات قابلة للمس)"
        ),
        "desc_exit" to mapOf(
            KO to "종료: 원을 길게 누르기", EN to "Exit: long-press the circle",
            JA to "終了: 円を長押し", ZH to "退出: 长按圆圈",
            ES to "Salir: mantén pulsado el círculo", FR to "Quitter : appui long sur le cercle",
            DE to "Beenden: Kreis lange drücken", RU to "Выход: удерживайте круг",
            PT to "Sair: pressione e segure o círculo", VI to "Thoát: nhấn giữ vòng tròn",
            TH to "ออก: กดวงกลมค้างไว้", ID to "Keluar: tekan lama lingkaran",
            HI to "बंद: गोले को देर तक दबाएं", AR to "الخروج: اضغط مطولاً على الدائرة"
        ),
        "start" to mapOf(
            KO to "메모 켜기", EN to "Start Memo", JA to "メモ開始", ZH to "开启便签",
            ES to "Iniciar", FR to "Démarrer", DE to "Starten", RU to "Включить",
            PT to "Iniciar", VI to "Bật ghi chú", TH to "เปิดบันทึก", ID to "Mulai",
            HI to "मेमो चालू करें", AR to "تشغيل المذكرة"
        ),
        "stop" to mapOf(
            KO to "메모 끄기", EN to "Stop Memo", JA to "メモ停止", ZH to "关闭便签",
            ES to "Detener", FR to "Arrêter", DE to "Stoppen", RU to "Выключить",
            PT to "Parar", VI to "Tắt ghi chú", TH to "ปิดบันทึก", ID to "Berhenti",
            HI to "मेमो बंद करें", AR to "إيقاف المذكرة"
        ),
        "language" to mapOf(
            KO to "언어 / Language", EN to "Language", JA to "言語", ZH to "语言",
            ES to "Idioma", FR to "Langue", DE to "Sprache", RU to "Язык",
            PT to "Idioma", VI to "Ngôn ngữ", TH to "ภาษา", ID to "Bahasa",
            HI to "भाषा", AR to "اللغة"
        ),
        "need_permission" to mapOf(
            KO to "'다른 앱 위에 표시' 권한을 허용해 주세요",
            EN to "Please allow 'Display over other apps'",
            JA to "「他のアプリの上に表示」を許可してください",
            ZH to "请允许\"显示在其他应用上层\"",
            ES to "Permite 'Mostrar sobre otras apps'",
            FR to "Autorisez « Superposition aux autres applis »",
            DE to "Bitte 'Über anderen Apps anzeigen' erlauben",
            RU to "Разрешите «Поверх других приложений»",
            PT to "Permita 'Sobrepor a outros apps'",
            VI to "Cho phép 'Hiển thị trên ứng dụng khác'",
            TH to "โปรดอนุญาต 'แสดงทับแอปอื่น'",
            ID to "Izinkan 'Tampil di atas aplikasi lain'",
            HI to "'अन्य ऐप्स के ऊपर दिखाएं' की अनुमति दें",
            AR to "يرجى السماح بـ 'العرض فوق التطبيقات الأخرى'"
        ),
        "first_memo" to mapOf(
            KO to "탭하면 수정, 드래그하면 이동", EN to "Tap ✏️ to edit", JA to "✏️を押して編集",
            ZH to "点✏️开始编辑", ES to "Toca ✏️ para editar", FR to "Touchez ✏️ pour éditer",
            DE to "✏️ zum Bearbeiten tippen", RU to "Нажмите ✏️ для правки",
            PT to "Toque ✏️ para editar", VI to "Chạm ✏️ để sửa", TH to "แตะ ✏️ เพื่อแก้ไข",
            ID to "Ketuk ✏️ untuk edit", HI to "संपादित करने के लिए ✏️ दबाएं", AR to "اضغط ✏️ للتحرير"
        ),
        "edit_hint" to mapOf(
            KO to "🔴 편집 모드: 드래그로 이동, 탭으로 수정", EN to "Edit mode: drag to move, tap to edit",
            JA to "編集モード: ドラッグで移動、タップで編集", ZH to "编辑模式: 拖动移动，点击修改",
            ES to "Edición: arrastra para mover, toca para editar",
            FR to "Édition : glisser pour déplacer, toucher pour éditer",
            DE to "Bearbeiten: ziehen zum Verschieben, tippen zum Ändern",
            RU to "Правка: перетащите или нажмите",
            PT to "Edição: arraste para mover, toque para editar",
            VI to "Sửa: kéo để di chuyển, chạm để sửa",
            TH to "แก้ไข: ลากเพื่อย้าย แตะเพื่อแก้",
            ID to "Edit: seret untuk pindah, ketuk untuk ubah",
            HI to "एडिट मोड: खींचें या टैप करें",
            AR to "التحرير: اسحب للنقل، اضغط للتعديل"
        ),
        "pass_hint" to mapOf(
            KO to "🟢 활성화: 아이콘 터치 가능", EN to "Pass mode: apps are touchable",
            JA to "通過モード: アプリをタッチ可能", ZH to "穿透模式: 可点击应用",
            ES to "Modo paso: apps táctiles", FR to "Mode passage : applis accessibles",
            DE to "Durchlassmodus: Apps antippbar", RU to "Пропуск: приложения доступны",
            PT to "Modo passagem: apps tocáveis", VI to "Chế độ xuyên: chạm được ứng dụng",
            TH to "โหมดทะลุ: แตะแอปได้", ID to "Mode tembus: aplikasi bisa disentuh",
            HI to "पास मोड: ऐप्स छू सकते हैं", AR to "وضع المرور: التطبيقات قابلة للمس"
        ),
        "new_memo" to mapOf(
            KO to "＋ 새 메모", EN to "＋ New Memo", JA to "＋ 新規メモ", ZH to "＋ 新便签",
            ES to "＋ Nueva nota", FR to "＋ Nouveau mémo", DE to "＋ Neue Notiz",
            RU to "＋ Новая заметка", PT to "＋ Nova nota", VI to "＋ Ghi chú mới",
            TH to "＋ บันทึกใหม่", ID to "＋ Catatan baru", HI to "＋ नया मेमो", AR to "＋ مذكرة جديدة"
        ),
        "new_memo_text" to mapOf(
            KO to "새 메모", EN to "New memo", JA to "新しいメモ", ZH to "新便签",
            ES to "Nueva nota", FR to "Nouveau mémo", DE to "Neue Notiz",
            RU to "Новая заметка", PT to "Nova nota", VI to "Ghi chú mới",
            TH to "บันทึกใหม่", ID to "Catatan baru", HI to "नया मेमो", AR to "مذكرة جديدة"
        ),
        "edit_title" to mapOf(
            KO to "메모 편집", EN to "Edit Memo", JA to "メモ編集", ZH to "编辑便签",
            ES to "Editar nota", FR to "Éditer le mémo", DE to "Notiz bearbeiten",
            RU to "Изменить заметку", PT to "Editar nota", VI to "Sửa ghi chú",
            TH to "แก้ไขบันทึก", ID to "Edit catatan", HI to "मेमो संपादित करें", AR to "تحرير المذكرة"
        ),
        "font" to mapOf(
            KO to "글꼴", EN to "Font", JA to "フォント", ZH to "字体",
            ES to "Fuente", FR to "Police", DE to "Schriftart", RU to "Шрифт",
            PT to "Fonte", VI to "Phông chữ", TH to "แบบอักษร", ID to "Font",
            HI to "फॉन्ट", AR to "الخط"
        ),
        "text_size" to mapOf(
            KO to "글자 크기", EN to "Text size", JA to "文字サイズ", ZH to "字体大小",
            ES to "Tamaño de texto", FR to "Taille du texte", DE to "Textgröße",
            RU to "Размер текста", PT to "Tamanho do texto", VI to "Cỡ chữ",
            TH to "ขนาดตัวอักษร", ID to "Ukuran teks", HI to "अक्षर आकार", AR to "حجم النص"
        ),
        "bg_alpha" to mapOf(
            KO to "배경 진하기 (0 = 완전 투명)", EN to "Background opacity (0 = transparent)",
            JA to "背景の濃さ (0 = 完全透明)", ZH to "背景深浅 (0 = 完全透明)",
            ES to "Opacidad de fondo (0 = transparente)", FR to "Opacité du fond (0 = transparent)",
            DE to "Hintergrund (0 = transparent)", RU to "Фон (0 = прозрачный)",
            PT to "Opacidade do fundo (0 = transparente)", VI to "Độ đậm nền (0 = trong suốt)",
            TH to "ความเข้มพื้นหลัง (0 = โปร่งใส)", ID to "Kepekatan latar (0 = transparan)",
            HI to "पृष्ठभूमि गहराई (0 = पारदर्शी)", AR to "شفافية الخلفية (0 = شفاف)"
        ),
        "save" to mapOf(
            KO to "저장", EN to "Save", JA to "保存", ZH to "保存", ES to "Guardar",
            FR to "Enregistrer", DE to "Speichern", RU to "Сохранить", PT to "Salvar",
            VI to "Lưu", TH to "บันทึก", ID to "Simpan", HI to "सहेजें", AR to "حفظ"
        ),
        "cancel" to mapOf(
            KO to "취소", EN to "Cancel", JA to "キャンセル", ZH to "取消", ES to "Cancelar",
            FR to "Annuler", DE to "Abbrechen", RU to "Отмена", PT to "Cancelar",
            VI to "Hủy", TH to "ยกเลิก", ID to "Batal", HI to "रद्द करें", AR to "إلغاء"
        ),
        "delete" to mapOf(
            KO to "삭제", EN to "Delete", JA to "削除", ZH to "删除", ES to "Eliminar",
            FR to "Supprimer", DE to "Löschen", RU to "Удалить", PT to "Excluir",
            VI to "Xóa", TH to "ลบ", ID to "Hapus", HI to "हटाएं", AR to "حذف"
        )
    )

    fun get(ctx: Context): String =
        ctx.getSharedPreferences("settings", Context.MODE_PRIVATE)
            .getString("lang", KO) ?: KO

    fun set(ctx: Context, lang: String) {
        ctx.getSharedPreferences("settings", Context.MODE_PRIVATE)
            .edit().putString("lang", lang).apply()
    }

    fun s(ctx: Context, key: String): String =
        strings[key]?.get(get(ctx)) ?: strings[key]?.get(KO) ?: key
}
