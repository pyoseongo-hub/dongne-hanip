package com.pyoseongo.memozzang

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
        // ✍️ 글자 진하기 (2026-08-16 사용자: "글씨도 투명도 조절해서 쓸 수는 없나").
        //    이름에 **옅게만 된다**는 뜻을 담았다 — "진하기"만 적어 두면 끝까지 올려도
        //    안 진해지는 것을 두고 고장으로 읽는다. 최대가 곧 지금 상태라는 것을 말해 준다.
        "text_alpha" to mapOf(
            KO to "글자 진하기 (100 = 지금 그대로)", EN to "Text opacity (100 = as now)",
            JA to "文字の濃さ (100 = 今のまま)", ZH to "文字深浅 (100 = 保持现状)",
            ES to "Opacidad del texto (100 = actual)", FR to "Opacité du texte (100 = actuel)",
            DE to "Textdeckkraft (100 = wie jetzt)", RU to "Плотность текста (100 = как сейчас)",
            PT to "Opacidade do texto (100 = atual)", VI to "Độ đậm chữ (100 = như hiện tại)",
            TH to "ความเข้มตัวอักษร (100 = เท่าเดิม)", ID to "Kepekatan teks (100 = seperti sekarang)",
            HI to "टेक्स्ट गहराई (100 = अभी जैसा)", AR to "شفافية النص (100 = كما هو)"
        ),
        // 🎚️ 통과 모드 선명도 (2026-08-16 사용자: "반투명 포기하고 직접 조절하게").
        //    이름에 **전체**를 박아 둔다 — 이 칸만 메모 하나가 아니라 전부를 바꾼다.
        "pass_alpha" to mapOf(
            KO to "활성화 선명도 (전체)", EN to "Pass-mode clarity (all memos)",
            JA to "通過モードの濃さ (全体)", ZH to "穿透模式清晰度 (全部)",
            ES to "Nitidez en modo paso (todas)", FR to "Netteté en mode passage (tout)",
            DE to "Klarheit im Durchlassmodus (alle)", RU to "Чёткость в сквозном режиме (все)",
            PT to "Nitidez no modo passagem (todas)", VI to "Độ rõ chế độ xuyên (tất cả)",
            TH to "ความชัดโหมดทะลุ (ทั้งหมด)", ID to "Ketajaman mode tembus (semua)",
            HI to "पास मोड स्पष्टता (सभी)", AR to "وضوح وضع المرور (الكل)"
        ),
        /*
         * 🗑️ `pass_alpha_warn` 은 **뺐다** (2026-08-16). 80% 를 넘기면
         *    "메모가 덮은 자리는 아래 앱이 안 눌립니다" 를 띄우고 있었다.
         *
         *    사용자: *"눌리는 건 문제없어. 선명도 높여서 안 보이는 건 소비자 선택이니
         *    밑에 문구 '안 눌린다'는 빼."*
         *
         *    맞는 말이다 — 막히는 자리는 **메모 글씨가 덮은 네모뿐**이고 나머지 화면은
         *    그대로 눌린다. 그 정도를 경고로 띄우면 **아무도 슬라이더를 못 올린다.**
         *    선명하게 볼지 말지는 쓰는 사람이 정할 일이다.
         *
         *    ⚠️ 되살리고 싶어지면: 겁주는 문구가 아니라 **무엇이 어디까지 막히는지**를
         *       적을 것. 지금 문구는 화면 전체가 막히는 것처럼 읽힌다.
         */
        /*
         * 🔒 **왜 더 올릴 수 없는지 한 줄로 알려 준다** (2026-08-17 사용자:
         *    *"선명도는 더 이상 우리가 할 게 없네. 안내 문구 정도만,
         *    선명도 아래 만들어 짧게, 안드로이드 규정상 안 된다 이런 식."*).
         *
         * ⚠️ **하루 전에 뺀 `pass_alpha_warn` 과 다른 것이다.** 헷갈리지 말 것 —
         *    · 뺀 것: 80%를 **넘긴 뒤에** 뜨는 ⚠️ 경고. 화면 전체가 막히는 것처럼 읽혀
         *      아무도 슬라이더를 못 올리게 만들었다.
         *    · 이것: **늘 떠 있는 설명**. 겁주는 말이 아니라 **까닭**이다 —
         *      "우리가 안 해 준 것"이 아니라 "안드로이드가 정한 것"임을 알려 준다.
         *
         * 📏 **2026-08-17 실측으로 문장을 고쳤다.** 사용자 폰 화면 두 장을 픽셀로 쟀더니
         *    편집 모드 글자는 255,235,60 (= 앱의 노랑 그대로, 즉 100%) 인데
         *    통과 모드는 235,211,62 로 **실제로 걸린 값이 약 0.8** 이었다.
         *    100% 를 달라고 했는데 **폰이 0.8 로 깎아서 그린 것**이다 —
         *    그 0.8 은 터치 통과의 바로 그 0.8 이다.
         *    같은 날 사용자가 *"눌리는 건 문제없어"* 라고 한 것이 증거를 하나 더 준다:
         *    진짜 1.0 이었다면 그 자리는 안 눌렸어야 한다.
         *    → 기기가 규정을 **터치를 막는 대신 창을 흐리게 만드는 방식**으로 지킨다.
         *    ⚠️ 그래서 "80% 넘으면 터치가 막힌다"는 **기기에 따라 다르다.** 그렇게 적는다.
         *
         * 📄 규정의 출처와 전말은 `docs-안드로이드12-터치통과.md` 에 있다.
         */
        "pass_alpha_note" to mapOf(
            KO to "안드로이드가 통과 창을 80%로 묶습니다 — 그 위는 기기에 따라 더 안 진해지거나 메모 자리 터치가 막힙니다",
            EN to "Android caps a pass-through overlay at 80%. Above that, some phones simply won't get darker; others stop taps on the memo",
            JA to "Android は通過ウィンドウを 80% までに制限します。それ以上は端末により、濃くならないかメモ部分のタップが効きません",
            ZH to "Android 将穿透窗口限制在 80%。超过后，有些手机不会更深，有些则便签处无法点击",
            ES to "Android limita la superposición al 80%. Por encima, algunos móviles no se oscurecen y otros bloquean los toques en la nota",
            FR to "Android limite la fenêtre traversante à 80 %. Au-delà, certains téléphones ne s'assombrissent pas, d'autres bloquent les appuis sur la note",
            DE to "Android begrenzt das Durchlassfenster auf 80%. Darüber wird es je nach Gerät nicht dunkler oder Tipps auf der Notiz gehen verloren",
            RU to "Android ограничивает сквозное окно 80%. Выше — на одних телефонах ярче не станет, на других не проходят нажатия по заметке",
            PT to "O Android limita a janela de passagem a 80%. Acima disso, alguns aparelhos não escurecem e outros bloqueiam toques na nota",
            VI to "Android giới hạn cửa sổ xuyên ở 80%. Trên mức đó, tùy máy sẽ không đậm hơn hoặc chặn chạm vùng ghi chú",
            TH to "Android จำกัดหน้าต่างทะลุไว้ที่ 80% เกินกว่านั้นบางเครื่องจะไม่เข้มขึ้น บางเครื่องจะกดบริเวณบันทึกไม่ได้",
            ID to "Android membatasi jendela tembus di 80%. Di atas itu, sebagian ponsel tidak makin pekat, sebagian memblokir sentuhan pada memo",
            HI to "Android पास-थ्रू विंडो को 80% तक सीमित करता है। इससे ऊपर कुछ फ़ोन गहरे नहीं होते, कुछ में मेमो पर टैप रुक जाता है",
            AR to "يحد أندرويد نافذة المرور عند 80%. فوق ذلك لا تزداد العتامة في بعض الأجهزة، وتتوقف اللمسات على الملاحظة في أخرى"
        ),
        "bg_alpha_line" to mapOf(
            KO to "테두리만", EN to "outline only", JA to "枠だけ", ZH to "仅边框",
            ES to "solo contorno", FR to "contour seul", DE to "nur Rahmen", RU to "только контур",
            PT to "só contorno", VI to "chỉ viền", TH to "เฉพาะขอบ", ID to "hanya garis",
            HI to "सिर्फ़ किनारा", AR to "الحدود فقط"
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
        ),

        // ---------- v2: 메모가 보이는 자리가 셋으로 늘었다 ----------
        "no_memo" to mapOf(
            KO to "메모 없음", EN to "No memos", JA to "メモなし", ZH to "暂无便签",
            ES to "Sin notas", FR to "Aucun mémo", DE to "Keine Notizen",
            RU to "Нет заметок", PT to "Sem notas", VI to "Chưa có ghi chú",
            TH to "ไม่มีบันทึก", ID to "Tidak ada catatan", HI to "कोई मेमो नहीं",
            AR to "لا توجد مذكرات"
        ),
        "more_places" to mapOf(
            KO to "메모가 보이는 곳", EN to "Where memos show up", JA to "メモが表示される場所",
            ZH to "便签显示的位置", ES to "Dónde aparecen las notas",
            FR to "Où les mémos apparaissent", DE to "Wo Notizen erscheinen",
            RU to "Где видны заметки", PT to "Onde as notas aparecem",
            VI to "Nơi hiển thị ghi chú", TH to "ที่ที่บันทึกจะแสดง",
            ID to "Tempat catatan muncul", HI to "मेमो कहाँ दिखते हैं",
            AR to "أين تظهر المذكرات"
        ),
        "pin_label" to mapOf(
            KO to "알림에 고정", EN to "Pin to notifications", JA to "通知に固定",
            ZH to "固定到通知栏", ES to "Fijar en notificaciones",
            FR to "Épingler aux notifications", DE to "An Benachrichtigungen anheften",
            RU to "Закрепить в уведомлениях", PT to "Fixar nas notificações",
            VI to "Ghim vào thông báo", TH to "ปักหมุดในการแจ้งเตือน",
            ID to "Sematkan di notifikasi", HI to "सूचनाओं में पिन करें",
            AR to "تثبيت في الإشعارات"
        ),
        "pin_hint" to mapOf(
            KO to "잠금화면에서도 보입니다 · 권한 필요 없음",
            EN to "Visible on the lock screen · No permission needed",
            JA to "ロック画面にも表示 · 権限不要",
            ZH to "锁屏也能看到 · 无需权限",
            ES to "Visible en la pantalla de bloqueo · Sin permisos",
            FR to "Visible sur l'écran de verrouillage · Aucune autorisation",
            DE to "Auch auf dem Sperrbildschirm · Keine Berechtigung nötig",
            RU to "Видно на экране блокировки · Без разрешений",
            PT to "Visível na tela de bloqueio · Sem permissão",
            VI to "Hiện trên màn hình khóa · Không cần quyền",
            TH to "เห็นได้บนหน้าจอล็อก · ไม่ต้องขอสิทธิ์",
            ID to "Terlihat di layar kunci · Tanpa izin",
            HI to "लॉक स्क्रीन पर दिखता है · अनुमति नहीं चाहिए",
            AR to "يظهر على شاشة القفل · بدون أذونات"
        ),
        "widget_label" to mapOf(
            KO to "홈 화면 위젯", EN to "Home screen widget", JA to "ホーム画面ウィジェット",
            ZH to "主屏幕小组件", ES to "Widget de inicio", FR to "Widget d'accueil",
            DE to "Startbildschirm-Widget", RU to "Виджет на экране",
            PT to "Widget da tela inicial", VI to "Tiện ích màn hình chính",
            TH to "วิดเจ็ตหน้าจอหลัก", ID to "Widget layar utama",
            HI to "होम स्क्रीन विजेट", AR to "أداة الشاشة الرئيسية"
        ),
        "widget_hint" to mapOf(
            KO to "홈 화면을 길게 눌러 위젯을 추가하세요",
            EN to "Long-press your home screen to add the widget",
            JA to "ホーム画面を長押しでウィジェット追加",
            ZH to "长按主屏幕添加小组件",
            ES to "Mantén pulsada la pantalla de inicio para añadir el widget",
            FR to "Appui long sur l'écran d'accueil pour ajouter le widget",
            DE to "Startbildschirm lange drücken, um das Widget hinzuzufügen",
            RU to "Удерживайте главный экран, чтобы добавить виджет",
            PT to "Toque e segure a tela inicial para adicionar o widget",
            VI to "Nhấn giữ màn hình chính để thêm tiện ích",
            TH to "กดหน้าจอหลักค้างไว้เพื่อเพิ่มวิดเจ็ต",
            ID to "Tekan lama layar utama untuk menambah widget",
            HI to "विजेट जोड़ने के लिए होम स्क्रीन देर तक दबाएं",
            AR to "اضغط مطولاً على الشاشة الرئيسية لإضافة الأداة"
        ),
        "tile_label" to mapOf(
            KO to "퀵 설정 타일", EN to "Quick settings tile", JA to "クイック設定タイル",
            ZH to "快捷设置磁贴", ES to "Mosaico de ajustes rápidos",
            FR to "Tuile de réglages rapides", DE to "Schnelleinstellungs-Kachel",
            RU to "Плитка быстрых настроек", PT to "Bloco de configurações rápidas",
            VI to "Ô cài đặt nhanh", TH to "ไทล์การตั้งค่าด่วน",
            ID to "Tile setelan cepat", HI to "क्विक सेटिंग्स टाइल",
            AR to "مربع الإعدادات السريعة"
        ),
        "tile_hint" to mapOf(
            KO to "알림창을 내려 타일 편집에서 추가하세요",
            EN to "Pull down the shade and add the tile in edit mode",
            JA to "通知パネルを開きタイル編集から追加",
            ZH to "下拉通知栏，在编辑磁贴中添加",
            ES to "Despliega el panel y añade el mosaico en editar",
            FR to "Ouvrez le volet et ajoutez la tuile en mode édition",
            DE to "Benachrichtigungsleiste öffnen und Kachel hinzufügen",
            RU to "Откройте шторку и добавьте плитку в режиме правки",
            PT to "Abra o painel e adicione o bloco na edição",
            VI to "Kéo bảng thông báo và thêm ô trong chế độ sửa",
            TH to "เลื่อนแถบแจ้งเตือนลงแล้วเพิ่มไทล์ในโหมดแก้ไข",
            ID to "Tarik panel notifikasi dan tambahkan tile di mode edit",
            HI to "नोटिफिकेशन शेड खोलें और एडिट में टाइल जोड़ें",
            AR to "اسحب لوحة الإشعارات وأضف المربع من وضع التحرير"
        ),
        "on" to mapOf(
            KO to "켜짐", EN to "On", JA to "オン", ZH to "已开启", ES to "Activado",
            FR to "Activé", DE to "An", RU to "Вкл", PT to "Ligado", VI to "Bật",
            TH to "เปิด", ID to "Aktif", HI to "चालू", AR to "مفعّل"
        ),
        "off" to mapOf(
            KO to "꺼짐", EN to "Off", JA to "オフ", ZH to "已关闭", ES to "Desactivado",
            FR to "Désactivé", DE to "Aus", RU to "Выкл", PT to "Desligado", VI to "Tắt",
            TH to "ปิด", ID to "Nonaktif", HI to "बंद", AR to "معطّل"
        ),
        "unpin" to mapOf(
            KO to "고정 해제", EN to "Unpin", JA to "解除", ZH to "取消固定",
            ES to "Quitar", FR to "Détacher", DE to "Lösen", RU to "Открепить",
            PT to "Desafixar", VI to "Bỏ ghim", TH to "เลิกปักหมุด", ID to "Lepas",
            HI to "हटाएं", AR to "إلغاء التثبيت"
        ),
        "notif_needed" to mapOf(
            KO to "알림 권한을 허용해 주세요", EN to "Please allow notifications",
            JA to "通知の許可が必要です", ZH to "请允许通知权限",
            ES to "Permite las notificaciones", FR to "Autorisez les notifications",
            DE to "Bitte Benachrichtigungen erlauben", RU to "Разрешите уведомления",
            PT to "Permita as notificações", VI to "Vui lòng cho phép thông báo",
            TH to "โปรดอนุญาตการแจ้งเตือน", ID to "Izinkan notifikasi",
            HI to "कृपया सूचनाओं की अनुमति दें", AR to "يرجى السماح بالإشعارات"
        ),
        // 알림 권한이 없으면 '실행 중' 알림 자체가 알림창에 안 뜬다(안드로이드 13 규칙).
        // 그러면 🆘 비상 끄기 단추도 같이 사라진다 — 그래서 이유를 또렷이 알려 준다.
        "notif_blocked" to mapOf(
            KO to "알림이 꺼져 있어요 — 눌러서 켜기",
            EN to "Notifications are off — tap to turn on",
            JA to "通知がオフです — タップしてオン",
            ZH to "通知已关闭 — 点击开启",
            ES to "Notificaciones desactivadas — toca para activar",
            FR to "Notifications désactivées — appuyez pour activer",
            DE to "Benachrichtigungen aus — zum Einschalten tippen",
            RU to "Уведомления выключены — нажмите, чтобы включить",
            PT to "Notificações desativadas — toque para ativar",
            VI to "Thông báo đang tắt — chạm để bật",
            TH to "การแจ้งเตือนปิดอยู่ — แตะเพื่อเปิด",
            ID to "Notifikasi mati — ketuk untuk menyalakan",
            HI to "सूचनाएं बंद हैं — चालू करने के लिए दबाएं",
            AR to "الإشعارات مغلقة — اضغط للتشغيل"
        ),
        "notif_why" to mapOf(
            KO to "알림이 꺼져 있으면 비상 '메모 끄기' 단추도 보이지 않습니다",
            EN to "With notifications off, the emergency Stop button is hidden too",
            JA to "通知がオフだと緊急の「停止」ボタンも表示されません",
            ZH to "通知关闭时，紧急关闭按钮也不会显示",
            ES to "Sin notificaciones, el botón de parada de emergencia tampoco aparece",
            FR to "Sans notifications, le bouton d'arrêt d'urgence est aussi masqué",
            DE to "Ohne Benachrichtigungen fehlt auch der Not-Aus-Knopf",
            RU to "Без уведомлений кнопка аварийного выключения тоже не видна",
            PT to "Sem notificações, o botão de parada de emergência também some",
            VI to "Tắt thông báo thì nút Dừng khẩn cấp cũng bị ẩn",
            TH to "ถ้าปิดการแจ้งเตือน ปุ่มหยุดฉุกเฉินก็จะไม่แสดง",
            ID to "Jika notifikasi mati, tombol Berhenti darurat juga tersembunyi",
            HI to "सूचनाएं बंद होने पर आपात 'बंद करें' बटन भी नहीं दिखता",
            AR to "عند إيقاف الإشعارات يختفي أيضًا زر الإيقاف الطارئ"
        ),
        // 원을 오래 누르면 앱이 꺼진다. 조용히 꺼지면 사용자는 "고장 났다"고 느낀다.
        "hold_to_quit" to mapOf(
            KO to "손을 떼면 메모짱이 꺼집니다",
            EN to "Release to stop MemoZzang",
            JA to "指を離すとメモちゃんが停止します",
            ZH to "松手即可关闭便签酱",
            ES to "Suelta para detener MemoZzang",
            FR to "Relâchez pour arrêter MemoZzang",
            DE to "Loslassen, um MemoZzang zu beenden",
            RU to "Отпустите, чтобы выключить MemoZzang",
            PT to "Solte para parar o MemoZzang",
            VI to "Thả tay để tắt MemoZzang",
            TH to "ปล่อยนิ้วเพื่อปิด MemoZzang",
            ID to "Lepaskan untuk mematikan MemoZzang",
            HI to "छोड़ने पर MemoZzang बंद हो जाएगा",
            AR to "ارفع إصبعك لإيقاف MemoZzang"
        ),
        "stopped" to mapOf(
            KO to "메모짱을 껐습니다", EN to "MemoZzang stopped",
            JA to "メモちゃんを停止しました", ZH to "已关闭便签酱",
            ES to "MemoZzang detenido", FR to "MemoZzang arrêté",
            DE to "MemoZzang beendet", RU to "MemoZzang выключен",
            PT to "MemoZzang parado", VI to "Đã tắt MemoZzang",
            TH to "ปิด MemoZzang แล้ว", ID to "MemoZzang dimatikan",
            HI to "MemoZzang बंद हो गया", AR to "تم إيقاف MemoZzang"
        ),
        "notif_test" to mapOf(
            KO to "눌러서 시험 알림 보내기", EN to "Tap to send a test notification",
            JA to "タップしてテスト通知", ZH to "点击发送测试通知",
            ES to "Toca para enviar una notificación de prueba",
            FR to "Appuyez pour envoyer une notification test",
            DE to "Tippen für Test-Benachrichtigung",
            RU to "Нажмите, чтобы отправить тестовое уведомление",
            PT to "Toque para enviar uma notificação de teste",
            VI to "Chạm để gửi thông báo thử",
            TH to "แตะเพื่อส่งการแจ้งเตือนทดสอบ",
            ID to "Ketuk untuk mengirim notifikasi uji",
            HI to "परीक्षण सूचना भेजने के लिए दबाएं",
            AR to "اضغط لإرسال إشعار تجريبي"
        ),
        // 💳 제목 뒤에 붙는 작은 꼬리표. 자물쇠 대신 글자로 — 벽이 아니라 정보다.
        "premium_tag" to mapOf(
            KO to "프리미엄", EN to "Premium", JA to "プレミアム", ZH to "高级",
            ES to "Premium", FR to "Premium", DE to "Premium", RU to "Премиум",
            PT to "Premium", VI to "Premium", TH to "พรีเมียม", ID to "Premium",
            HI to "प्रीमियम", AR to "مميز"
        ),
        // 🔤 글꼴 갈래 이름 (2026-08-13 폰트 업그레이드). 26개를 한 줄에 늘어놓으면
        //    아무도 끝까지 안 민다 — 갈래로 묶어야 고를 수 있다.
        "font_group_plain" to mapOf(
            KO to "차분한", EN to "Clean", JA to "シンプル", ZH to "简洁",
            ES to "Sobrias", FR to "Sobres", DE to "Schlicht", RU to "Спокойные",
            PT to "Sóbrias", VI to "Đơn giản", TH to "เรียบ", ID to "Bersih",
            HI to "सरल", AR to "بسيط"
        ),
        "font_group_hand" to mapOf(
            KO to "손글씨", EN to "Handwriting", JA to "手書き", ZH to "手写",
            ES to "Manuscritas", FR to "Manuscrites", DE to "Handschrift", RU to "Рукописные",
            PT to "Manuscritas", VI to "Viết tay", TH to "ลายมือ", ID to "Tulisan tangan",
            HI to "हस्तलेखन", AR to "خط اليد"
        ),
        "font_group_bold" to mapOf(
            KO to "굵고 큰", EN to "Bold", JA to "太字", ZH to "粗体",
            ES to "Gruesas", FR to "Grasses", DE to "Fett", RU to "Жирные",
            PT to "Grossas", VI to "Đậm", TH to "หนา", ID to "Tebal",
            HI to "मोटा", AR to "عريض"
        ),
        "font_group_quirky" to mapOf(
            KO to "개성", EN to "Playful", JA to "個性的", ZH to "个性",
            ES to "Divertidas", FR to "Originales", DE to "Verspielt", RU to "Необычные",
            PT to "Divertidas", VI to "Cá tính", TH to "มีสไตล์", ID to "Unik",
            HI to "अनोखा", AR to "مميز"
        ),
        // 🐞 2026-08-10 "글꼴도 안 보이는데" 의 뿌리 — 안 온 글꼴은 조용히 시스템
        //    글꼴로 대체돼서 사용자 눈에는 "눌러도 안 바뀐다" 로 보였다. 이제 말해 준다.
        "font_loading" to mapOf(
            KO to "글꼴을 받는 중이에요 — 잠시 뒤 바뀝니다",
            EN to "Getting the font — it will change shortly",
            JA to "フォントを取得中です — まもなく変わります",
            ZH to "正在获取字体 — 稍后会更换",
            ES to "Obteniendo la fuente: cambiará en breve",
            FR to "Téléchargement de la police : ça va changer",
            DE to "Schriftart wird geladen – gleich ändert sie sich",
            RU to "Загружается шрифт — скоро изменится",
            PT to "Obtendo a fonte — vai mudar em breve",
            VI to "Đang tải phông chữ — sẽ đổi ngay",
            TH to "กำลังโหลดฟอนต์ — จะเปลี่ยนในไม่ช้า",
            ID to "Mengambil font — akan berubah sebentar lagi",
            HI to "फ़ॉन्ट आ रहा है — जल्द बदल जाएगा",
            AR to "جارٍ تنزيل الخط — سيتغير قريبًا"
        ),
        // 🚶 자리 옮김 (2026-08-15 사용자: "자리 옮김도 있지 않나")
        "drift" to mapOf(
            KO to "자리 옮김", EN to "Drift", JA to "位置ずらし", ZH to "位置微移",
            ES to "Desplazamiento", FR to "Déplacement", DE to "Versetzen",
            RU to "Смещение", PT to "Deslocamento", VI to "Dời chỗ",
            TH to "ขยับตำแหน่ง", ID to "Geser posisi", HI to "जगह बदलना",
            AR to "تغيير الموضع"
        ),
        // 🔀 켬/끔 스위치 (2026-08-15 사용자: "기능 중 '안 씀' 있으면 온 오프").
        //    '안 씀'은 다른 것들과 층이 다르다 — 살랑·숨쉬기·반짝은 "무엇을"이고,
        //    안 씀은 "쓰냐 마냐"다. 갈라 두면 끄는 길이 언제나 같은 자리에 있다.
        "sw_on" to mapOf(
            KO to "켬", EN to "On", JA to "オン", ZH to "开",
            ES to "Sí", FR to "Oui", DE to "An", RU to "Вкл",
            PT to "Sim", VI to "Bật", TH to "เปิด", ID to "Nyala",
            HI to "चालू", AR to "تشغيل"
        ),
        "sw_off" to mapOf(
            KO to "끔", EN to "Off", JA to "オフ", ZH to "关",
            ES to "No", FR to "Non", DE to "Aus", RU to "Выкл",
            PT to "Não", VI to "Tắt", TH to "ปิด", ID to "Mati",
            HI to "बंद", AR to "إيقاف"
        ),
        // ✨ 움직임 (2026-08-13) — 꾸미기이면서 눈에 띄게 하는 힘
        "move" to mapOf(
            KO to "움직임", EN to "Motion", JA to "動き", ZH to "动效",
            ES to "Movimiento", FR to "Mouvement", DE to "Bewegung", RU to "Движение",
            PT to "Movimento", VI to "Chuyển động", TH to "การเคลื่อนไหว", ID to "Gerakan",
            HI to "गति", AR to "حركة"
        ),
        "move_desc" to mapOf(
            KO to "아주 조금 움직여 눈에 다시 들어오게 합니다",
            EN to "A tiny motion so it catches your eye again",
            JA to "ほんの少し動いて、また目に入ります",
            ZH to "轻微动效，让你再次注意到",
            ES to "Un movimiento mínimo para volver a llamar la atención",
            FR to "Un léger mouvement pour attirer à nouveau l'œil",
            DE to "Eine kleine Bewegung, damit es wieder auffällt",
            RU to "Лёгкое движение, чтобы снова заметить",
            PT to "Um leve movimento para chamar a atenção de novo",
            VI to "Chuyển động nhẹ để bạn chú ý lại",
            TH to "ขยับเล็กน้อยเพื่อให้สะดุดตาอีกครั้ง",
            ID to "Gerakan kecil agar kembali terlihat",
            HI to "हल्की सी हलचल ताकि फिर नज़र आए",
            AR to "حركة خفيفة لتلفت الانتباه من جديد"
        ),
        /*
         * 🌫️ **글자가 조금 흐려 보이는 것에 대한 안내** (2026-08-18 사용자 요청).
         *
         * 처음엔 *"움직이는 동안"* 이라고 적었는데 사용자가 바로잡았다:
         * *"움직임 말고도 흐려지니까 — 이 메모의 기능 특징상 글자의 흐림이 있습니다"*.
         *
         * 맞는 지적이다. 흐림의 출처가 하나가 아니다:
         * · **반투명하게 겹쳐 그린다** — 이 앱의 존재 이유 자체다
         * · **선명도가 0.8 로 묶인다** — 안드로이드 규정([pass_alpha_note])
         * · **움직이면 기울여 그린다** — 살랑 ±3°, 숨쉬기 4%
         *
         * 하나만 짚으면 나머지를 겪을 때 "그럼 이건 고장인가" 가 된다.
         * → **원인을 나열하지 말고 '이 앱은 원래 그렇다'로 한 번에 말한다.**
         * ⚠️ 겁주지 않는다. "고장"이 아니라 "이렇게 보인다"로 적는다.
         */
        "move_note" to mapOf(
            KO to "이 앱의 기능 특성상 글자가 조금 흐려 보일 수 있습니다 — 화면 위에 반투명하게 겹쳐 그리기 때문입니다",
            EN to "Text can look a little soft — this app draws it semi-transparently over the screen",
            JA to "このアプリの仕組み上、文字が少しにじんで見えることがあります — 画面の上に半透明で重ねて描くためです",
            ZH to "受本应用的工作方式影响，文字可能略显模糊 — 因为是半透明地叠加在屏幕上绘制的",
            ES to "El texto puede verse algo suave: la app lo dibuja semitransparente sobre la pantalla",
            FR to "Le texte peut paraître un peu flou : l'appli le dessine en semi-transparence par-dessus l'écran",
            DE to "Die Schrift kann etwas weich wirken — die App zeichnet sie halbtransparent über den Bildschirm",
            RU to "Текст может выглядеть чуть мягче — приложение рисует его полупрозрачно поверх экрана",
            PT to "O texto pode parecer um pouco suave — o app o desenha semitransparente sobre a tela",
            VI to "Chữ có thể hơi mờ — ứng dụng vẽ chữ bán trong suốt đè lên màn hình",
            TH to "ตัวอักษรอาจดูจางเล็กน้อย เพราะแอปวาดทับหน้าจอแบบกึ่งโปร่งใส",
            ID to "Teks bisa terlihat agak lembut — aplikasi menggambarnya semi-transparan di atas layar",
            HI to "इस ऐप के काम करने के तरीके से अक्षर थोड़े धुँधले लग सकते हैं — ये स्क्रीन पर अर्ध-पारदर्शी बनाए जाते हैं",
            AR to "قد يبدو النص أنعم قليلًا — يرسمه التطبيق شبه شفاف فوق الشاشة"
        ),
        "move_sway" to mapOf(
            KO to "살랑", EN to "Sway", JA to "ゆらゆら", ZH to "轻摆",
            ES to "Balanceo", FR to "Balancement", DE to "Wiegen", RU to "Покачивание",
            PT to "Balanço", VI to "Đung đưa", TH to "แกว่ง", ID to "Ayun",
            HI to "झूलना", AR to "تمايل"
        ),
        "move_breath" to mapOf(
            KO to "숨쉬기", EN to "Breathe", JA to "呼吸", ZH to "呼吸",
            ES to "Respirar", FR to "Respiration", DE to "Atmen", RU to "Дыхание",
            PT to "Respirar", VI to "Thở", TH to "หายใจ", ID to "Bernapas",
            HI to "साँस", AR to "تنفّس"
        ),
        "move_twinkle" to mapOf(
            KO to "반짝", EN to "Twinkle", JA to "きらきら", ZH to "闪烁",
            ES to "Destello", FR to "Scintillement", DE to "Funkeln", RU to "Мерцание",
            PT to "Brilho", VI to "Lấp lánh", TH to "ระยิบระยับ", ID to "Berkelip",
            HI to "टिमटिमाहट", AR to "وميض"
        ),
        // ✒️ 글자 효과 (2026-08-14) — 꾸미기 두 번째 갈래
        "fx" to mapOf(
            KO to "글자 효과", EN to "Text effect", JA to "文字の効果", ZH to "文字效果",
            ES to "Efecto de texto", FR to "Effet de texte", DE to "Texteffekt",
            RU to "Эффект текста", PT to "Efeito de texto", VI to "Hiệu ứng chữ",
            TH to "เอฟเฟกต์ตัวอักษร", ID to "Efek teks", HI to "टेक्स्ट प्रभाव",
            AR to "تأثير النص"
        ),
        "fx_desc" to mapOf(
            KO to "테두리는 그대로 두고 멋만 더합니다",
            EN to "Adds flair while keeping the readable outline",
            JA to "縁取りはそのまま、見た目だけ足します",
            ZH to "保留描边，只添加质感",
            ES to "Añade estilo sin quitar el contorno legible",
            FR to "Ajoute du style en gardant le contour lisible",
            DE to "Mehr Stil, die lesbare Kontur bleibt",
            RU to "Добавляет стиль, обводка остаётся",
            PT to "Dá estilo mantendo o contorno legível",
            VI to "Thêm nét đẹp mà vẫn giữ viền dễ đọc",
            TH to "เพิ่มความสวยโดยยังคงเส้นขอบให้อ่านง่าย",
            ID to "Menambah gaya tanpa menghilangkan garis tepi",
            HI to "पढ़ने लायक किनारा वैसा ही, बस सजावट",
            AR to "يضيف لمسة جمالية مع الإبقاء على الحدود"
        ),
        "fx_neon" to mapOf(
            KO to "네온", EN to "Neon", JA to "ネオン", ZH to "霓虹",
            ES to "Neón", FR to "Néon", DE to "Neon", RU to "Неон",
            PT to "Néon", VI to "Neon", TH to "นีออน", ID to "Neon",
            HI to "नियॉन", AR to "نيون"
        ),
        "fx_gradient" to mapOf(
            KO to "그라데이션", EN to "Gradient", JA to "グラデーション", ZH to "渐变",
            ES to "Degradado", FR to "Dégradé", DE to "Verlauf", RU to "Градиент",
            PT to "Gradiente", VI to "Chuyển màu", TH to "ไล่สี", ID to "Gradasi",
            HI to "ग्रेडिएंट", AR to "تدرّج لوني"
        ),
        // 🌈 그림자를 뺀 자리에 넣은 것 (2026-08-15). 색만 건드리니 배경 진하기와 안 겹친다
        "fx_rainbow" to mapOf(
            KO to "무지개", EN to "Rainbow", JA to "レインボー", ZH to "彩虹",
            ES to "Arcoíris", FR to "Arc-en-ciel", DE to "Regenbogen", RU to "Радуга",
            PT to "Arco-íris", VI to "Cầu vồng", TH to "สายรุ้ง", ID to "Pelangi",
            HI to "इंद्रधनुष", AR to "قوس قزح"
        ),
        // 📦 묶음 한 장 (2026-08-15 사용자: "판매는 전부 묶음이야. 사는 걸 망설이지 않게,
        //    사는 게 이익이다라는 감정이 들게"). 낱개 상품은 만들지 않는다.
        //    ⚠️ 금지어 — 후원·기부·응원·커피 한 잔. 그리고 "곧 잠깁니다" 같은 겁주기.
        "plus_title" to mapOf(
            KO to "메모짱 프리미엄", EN to "MemoZzang Premium", JA to "メモチャン プレミアム",
            ZH to "MemoZzang 高级版", ES to "MemoZzang Premium", FR to "MemoZzang Premium",
            DE to "MemoZzang Premium", RU to "MemoZzang Премиум", PT to "MemoZzang Premium",
            VI to "MemoZzang Premium", TH to "MemoZzang พรีเมียม", ID to "MemoZzang Premium",
            HI to "MemoZzang प्रीमियम", AR to "MemoZzang بريميوم"
        ),
        // 🚪 나가는 길 (2026-08-15 사용자: "이 화면 나가기·끄기가 없네. 결제 강요 같아").
        //    ⚠️ 죄책감 주는 말("안 살래요")을 쓰지 않는다. 그냥 닫는 것이다.
        "close" to mapOf(
            KO to "닫기", EN to "Close", JA to "閉じる", ZH to "关闭",
            ES to "Cerrar", FR to "Fermer", DE to "Schließen", RU to "Закрыть",
            PT to "Fechar", VI to "Đóng", TH to "ปิด", ID to "Tutup",
            HI to "बंद करें", AR to "إغلاق"
        ),
        // 🎁 파는 방식 전체가 이 세 줄이다 (2026-08-15 사용자):
        //    "60일 무료 · 기본 기능도 광고 없이 평생 무료 · 사용해 봐야 값어치를 알고 아낌없이 결제"
        //    그래서 화면 맨 위는 값이 아니라 **무료**다. 값은 목록을 다 본 뒤에 나온다.
        "plus_60_title" to mapOf(
            KO to "%d일 무료", EN to "%d days free", JA to "%d日間 無料", ZH to "%d 天免费",
            ES to "%d días gratis", FR to "%d jours gratuits", DE to "%d Tage gratis",
            RU to "%d дней бесплатно", PT to "%d dias grátis", VI to "Miễn phí %d ngày",
            TH to "ฟรี %d วัน", ID to "Gratis %d hari", HI to "%d दिन मुफ़्त",
            AR to "%d يومًا مجانًا"
        ),
        "plus_60_body" to mapOf(
            KO to "프리미엄 기능을 %d일 동안 그대로 쓸 수 있습니다. 잠기는 것이 하나도 없습니다.",
            EN to "Every premium feature is yours for %d days. Nothing is locked.",
            JA to "プレミアム機能を%d日間そのまま使えます。ロックされるものは一つもありません。",
            ZH to "所有高级功能可免费使用 %d 天，不锁定任何内容。",
            ES to "Todas las funciones premium durante %d días. Nada está bloqueado.",
            FR to "Toutes les fonctions premium pendant %d jours. Rien n'est bloqué.",
            DE to "Alle Premium-Funktionen für %d Tage. Nichts ist gesperrt.",
            RU to "Все премиум-функции на %d дней. Ничего не заблокировано.",
            PT to "Todos os recursos premium por %d dias. Nada fica bloqueado.",
            VI to "Dùng trọn tính năng cao cấp trong %d ngày. Không có gì bị khoá.",
            TH to "ใช้ฟีเจอร์พรีเมียมได้ครบ %d วัน ไม่มีอะไรถูกล็อก",
            ID to "Semua fitur premium selama %d hari. Tidak ada yang dikunci.",
            HI to "सभी प्रीमियम सुविधाएँ %d दिन तक। कुछ भी लॉक नहीं।",
            AR to "كل مزايا بريميوم لمدة %d يومًا. لا شيء مقفل."
        ),
        /*
         * 📣 여기서도 **"광고 없이"를 뺐다** (2026-08-17 사용자: *"광고 언급을 빼."*).
         *    'plus_f_noads' 와 같은 이유다 — 지금 빼면 값이 0, 나중에 빼면 약속을 깨는 일.
         *    ⚠️ **"평생 무료"는 그대로 둔다.** 이건 바꿀 생각이 없는 약속이고,
         *       광고를 넣더라도 기본 기능에 값을 받는다는 뜻이 아니라서 깨지지 않는다.
         */
        "plus_forever" to mapOf(
            KO to "기본 기능은 평생 무료입니다.",
            EN to "The basic features stay free forever.",
            JA to "基本機能はずっと無料です。",
            ZH to "基础功能永久免费。",
            ES to "Las funciones básicas son gratis para siempre.",
            FR to "Les fonctions de base restent gratuites à vie.",
            DE to "Die Grundfunktionen bleiben für immer gratis.",
            RU to "Базовые функции навсегда бесплатны.",
            PT to "Os recursos básicos são grátis para sempre.",
            VI to "Tính năng cơ bản miễn phí trọn đời.",
            TH to "ฟีเจอร์พื้นฐานฟรีตลอดชีพ",
            ID to "Fitur dasar gratis selamanya.",
            HI to "बुनियादी सुविधाएँ हमेशा मुफ़्त।",
            AR to "المزايا الأساسية مجانية للأبد."
        ),
        // 🔢 세는 숫자 + 무료/프리미엄 두 카드 (2026-08-15 사용자:
        //    "첫 사용 시 60일간 프리미엄 사용, 숫자 카운팅. 후 무료 버전 전환."
        //     "카드 위 무료 버전, 아래 프리미엄 버전")
        "plus_days_left" to mapOf(
            KO to "%d일 남았습니다", EN to "%d days left", JA to "残り%d日", ZH to "还剩 %d 天",
            ES to "Quedan %d días", FR to "%d jours restants", DE to "Noch %d Tage",
            RU to "Осталось %d дн.", PT to "Faltam %d dias", VI to "Còn %d ngày",
            TH to "เหลือ %d วัน", ID to "%d hari lagi", HI to "%d दिन बाकी",
            AR to "بقي %d يومًا"
        ),
        "plus_days_of" to mapOf(
            KO to "프리미엄 체험 %1일째 / %2일",
            EN to "Premium trial, day %1 of %2",
            JA to "プレミアム体験 %1日目 / %2日",
            ZH to "高级版体验第 %1 天 / 共 %2 天",
            ES to "Prueba premium, día %1 de %2",
            FR to "Essai premium, jour %1 sur %2",
            DE to "Premium-Test, Tag %1 von %2",
            RU to "Пробный премиум, день %1 из %2",
            PT to "Teste premium, dia %1 de %2",
            VI to "Dùng thử premium, ngày %1 / %2",
            TH to "ทดลองพรีเมียม วันที่ %1 จาก %2",
            ID to "Uji coba premium, hari %1 dari %2",
            HI to "प्रीमियम ट्रायल, %2 में से दिन %1",
            AR to "تجربة بريميوم، اليوم %1 من %2"
        ),
        "plus_after" to mapOf(
            KO to "끝나면 무료 버전으로 바뀝니다. 적어 두신 메모는 그대로 남고, 이미 꾸며 둔 메모도 그대로 보입니다.",
            EN to "After that it becomes the free version. Your memos stay, and ones you already decorated keep their look.",
            JA to "終わると無料版に切り替わります。書いたメモはそのまま残り、飾ったメモも見た目のままです。",
            ZH to "结束后会转为免费版。你写的便签仍在，已装饰过的也保持原样。",
            ES to "Después pasa a la versión gratuita. Tus notas siguen ahí y las ya decoradas conservan su aspecto.",
            FR to "Ensuite, la version gratuite prend le relais. Vos notes restent, et celles déjà décorées gardent leur allure.",
            DE to "Danach gilt die Gratisversion. Deine Notizen bleiben, bereits geschmückte behalten ihr Aussehen.",
            RU to "Потом включится бесплатная версия. Заметки останутся, а уже оформленные сохранят вид.",
            PT to "Depois passa para a versão gratuita. Suas notas ficam, e as já decoradas mantêm o visual.",
            VI to "Sau đó chuyển sang bản miễn phí. Ghi chú vẫn còn, những ghi chú đã trang trí giữ nguyên vẻ ngoài.",
            TH to "หลังจากนั้นจะเปลี่ยนเป็นรุ่นฟรี โน้ตของคุณยังอยู่ และโน้ตที่ตกแต่งไว้ก็คงเดิม",
            ID to "Setelah itu jadi versi gratis. Memo Anda tetap ada, yang sudah dihias pun tetap sama.",
            HI to "उसके बाद मुफ़्त संस्करण चलेगा। आपके मेमो बने रहेंगे, सजाए गए मेमो वैसे ही दिखेंगे।",
            AR to "بعدها تتحول إلى النسخة المجانية. مذكراتك تبقى، والمزيّنة تحتفظ بمظهرها."
        ),
        "plus_now_free" to mapOf(
            KO to "무료 버전으로 쓰고 계십니다", EN to "You are on the free version",
            JA to "無料版をお使いです", ZH to "您正在使用免费版",
            ES to "Estás en la versión gratuita", FR to "Vous utilisez la version gratuite",
            DE to "Du nutzt die Gratisversion", RU to "Вы на бесплатной версии",
            PT to "Você está na versão gratuita", VI to "Bạn đang dùng bản miễn phí",
            TH to "คุณกำลังใช้รุ่นฟรี", ID to "Anda memakai versi gratis",
            HI to "आप मुफ़्त संस्करण पर हैं", AR to "أنت على النسخة المجانية"
        ),
        "plus_owned_b" to mapOf(
            KO to "앞으로 나오는 업데이트도 전부 포함입니다.",
            EN to "Every future update is included too.",
            JA to "今後のアップデートもすべて含まれます。",
            ZH to "今后的所有更新也都包含在内。",
            ES to "Todas las actualizaciones futuras están incluidas.",
            FR to "Toutes les mises à jour futures sont incluses.",
            DE to "Alle künftigen Updates sind enthalten.",
            RU to "Все будущие обновления тоже входят.",
            PT to "Todas as atualizações futuras estão incluídas.",
            VI to "Mọi bản cập nhật sau này đều đã bao gồm.",
            TH to "รวมอัปเดตในอนาคตทั้งหมดด้วย",
            ID to "Semua pembaruan mendatang sudah termasuk.",
            HI to "आगे आने वाले सभी अपडेट भी शामिल हैं।",
            AR to "كل التحديثات المستقبلية مشمولة أيضًا."
        ),
        "plus_free_t" to mapOf(
            KO to "🆓 무료 버전", EN to "🆓 Free version", JA to "🆓 無料版", ZH to "🆓 免费版",
            ES to "🆓 Versión gratuita", FR to "🆓 Version gratuite", DE to "🆓 Gratisversion",
            RU to "🆓 Бесплатная версия", PT to "🆓 Versão gratuita", VI to "🆓 Bản miễn phí",
            TH to "🆓 รุ่นฟรี", ID to "🆓 Versi gratis", HI to "🆓 मुफ़्त संस्करण",
            AR to "🆓 النسخة المجانية"
        ),
        "plus_prem_t" to mapOf(
            KO to "🔒 프리미엄 버전", EN to "🔒 Premium version", JA to "🔒 プレミアム版",
            ZH to "🔒 高级版", ES to "🔒 Versión premium", FR to "🔒 Version premium",
            DE to "🔒 Premium-Version", RU to "🔒 Премиум-версия", PT to "🔒 Versão premium",
            VI to "🔒 Bản premium", TH to "🔒 รุ่นพรีเมียม", ID to "🔒 Versi premium",
            HI to "🔒 प्रीमियम संस्करण", AR to "🔒 النسخة المميزة"
        ),
        "plus_f_pass" to mapOf(
            KO to "화면 위 메모와 터치 통과 — 이 앱의 전부입니다",
            EN to "Memos over any screen, taps passing through — the whole point of the app",
            JA to "画面の上のメモとタッチ通過 — このアプリの本体です",
            ZH to "浮在任何画面上的便签，触摸可穿透 — 这就是本应用的核心",
            ES to "Notas sobre cualquier pantalla y toques que atraviesan: la esencia de la app",
            FR to "Des notes sur n'importe quel écran, les touches passent au travers : tout l'intérêt de l'app",
            DE to "Notizen über jedem Bildschirm, Tippen geht hindurch — der ganze Sinn der App",
            RU to "Заметки поверх любого экрана, касания проходят насквозь — суть приложения",
            PT to "Notas sobre qualquer tela, com toques que atravessam: a essência do app",
            VI to "Ghi chú nổi trên mọi màn hình, chạm vẫn xuyên qua — chính là cốt lõi của ứng dụng",
            TH to "โน้ตลอยเหนือทุกหน้าจอ แตะทะลุผ่านได้ — หัวใจของแอปนี้",
            ID to "Memo di atas layar apa pun, sentuhan tetap tembus — inti dari aplikasi ini",
            HI to "किसी भी स्क्रीन पर मेमो, टैप आर-पार — यही इस ऐप का सार है",
            AR to "مذكرات فوق أي شاشة واللمس ينفذ من خلالها — جوهر التطبيق"
        ),
        "plus_f_count" to mapOf(
            KO to "메모 개수 제한 없음", EN to "No limit on how many memos",
            JA to "メモの数に制限なし", ZH to "便签数量不限",
            ES to "Sin límite de notas", FR to "Aucune limite de notes",
            DE to "Keine Begrenzung der Notizen", RU to "Без ограничения на число заметок",
            PT to "Sem limite de notas", VI to "Không giới hạn số ghi chú",
            TH to "ไม่จำกัดจำนวนโน้ต", ID to "Tanpa batas jumlah memo",
            HI to "मेमो की संख्या पर कोई सीमा नहीं", AR to "بلا حد لعدد المذكرات"
        ),
        "plus_f_preset" to mapOf(
            KO to "모드 — 큰글씨·형광·파스텔", EN to "Modes — big text, highlight, pastel",
            JA to "モード — 大きい文字・蛍光・パステル", ZH to "模式 — 大字、荧光、粉彩",
            ES to "Modos: letra grande, fluorescente, pastel",
            FR to "Modes : grand texte, fluo, pastel",
            DE to "Modi — große Schrift, Neon, Pastell",
            RU to "Режимы — крупный текст, маркер, пастель",
            PT to "Modos: letra grande, fluorescente, pastel",
            VI to "Chế độ — chữ lớn, dạ quang, pastel",
            TH to "โหมด — ตัวใหญ่ ไฮไลต์ พาสเทล",
            ID to "Mode — huruf besar, stabilo, pastel",
            HI to "मोड — बड़ा अक्षर, हाइलाइट, पेस्टल", AR to "أوضاع — خط كبير، تظليل، باستيل"
        ),
        "plus_f_read" to mapOf(
            KO to "글자 크기·색·테두리 — 잘 보이는 것에는 값을 받지 않습니다",
            EN to "Text size, color and outline — we never charge for being readable",
            JA to "文字サイズ・色・縁取り — 読みやすさにお金はいただきません",
            ZH to "文字大小、颜色、描边 — 看得清这件事我们不收费",
            ES to "Tamaño, color y contorno: nunca cobramos por poder leer",
            FR to "Taille, couleur et contour : la lisibilité n'est jamais payante",
            DE to "Schriftgröße, Farbe und Kontur — für Lesbarkeit verlangen wir nichts",
            RU to "Размер, цвет и обводка — за читаемость мы не берём денег",
            PT to "Tamanho, cor e contorno: nunca cobramos por legibilidade",
            VI to "Cỡ chữ, màu và viền — chúng tôi không bao giờ thu tiền cho việc dễ đọc",
            TH to "ขนาด สี และเส้นขอบ — เราไม่คิดเงินกับการมองเห็นชัด",
            ID to "Ukuran, warna, dan garis tepi — keterbacaan tidak pernah kami tarifkan",
            HI to "अक्षर का आकार, रंग और किनारा — पढ़ पाने के पैसे हम नहीं लेते",
            AR to "حجم الخط ولونه وحدوده — لا نتقاضى مقابل الوضوح"
        ),
        "plus_f_exit" to mapOf(
            KO to "비상 끄기 — 갇혔을 때 빠져나오는 길",
            EN to "Emergency off — the way out if you ever get stuck",
            JA to "緊急オフ — 困ったときの逃げ道",
            ZH to "紧急关闭 — 万一卡住时的出口",
            ES to "Apagado de emergencia: la salida si algo se traba",
            FR to "Arrêt d'urgence : la sortie si vous êtes bloqué",
            DE to "Not-Aus — der Ausweg, falls du feststeckst",
            RU to "Аварийное выключение — выход, если что-то заклинило",
            PT to "Desligamento de emergência: a saída se algo travar",
            VI to "Tắt khẩn cấp — lối thoát khi bị kẹt",
            TH to "ปิดฉุกเฉิน — ทางออกเมื่อติดขัด",
            ID to "Mati darurat — jalan keluar kalau tersangkut",
            HI to "आपातकालीन बंद — फँस जाने पर बाहर निकलने का रास्ता",
            AR to "إيقاف طارئ — مخرجك إن علقت"
        ),
        /*
         * 📣 **"광고 없음"을 뺐다** (2026-08-17 사용자: *"광고 언급을 빼. 그럼 문제없어."*).
         *
         * 전환이 안 되면 배너까지 갈 수도 있다고 보고 **미리 약속을 거둔 것**이다.
         * 지금 빼면 값이 0이다 — 아직 쓰는 사람이 없다. 만 명이 *"광고 없음"* 을 보고
         * 깐 뒤에 빼면 그건 **"원래 없던 걸 넣었다"** 가 되어 별점으로 돌아온다.
         * 이 앱이 가장 무서워하는 그 실수(이 파일 맨 위 [Plus] 참고)와 같은 줄기다.
         *
         * ⚠️ 열쇠 이름(`plus_f_noads`)은 **그대로 둔다.** 이미 화면·검사가 쓰고 있고,
         *    이름을 바꾸면 얻는 것 없이 고칠 자리만 늘어난다. 뜻은 아래 글이 정한다.
         * ⚠️ 남은 둘(인터넷 권한·수집)도 **광고를 넣는 날 같이 깨진다.** 그때 함께 뺄 것 —
         *    무엇을 어디서 고쳐야 하는지는 [Ads] 에 적어 뒀다.
         */
        "plus_f_noads" to mapOf(
            KO to "인터넷 권한 없음 · 수집하는 데이터 없음",
            EN to "No internet permission, nothing collected",
            JA to "インターネット権限なし・収集なし",
            ZH to "没有联网权限，不收集数据",
            ES to "Sin permiso de internet y sin recopilar datos",
            FR to "Sans permission internet, aucune donnée collectée",
            DE to "Keine Internet-Berechtigung, keine Datenerfassung",
            RU to "Без доступа к интернету, ничего не собирается",
            PT to "Sem permissão de internet e sem coleta de dados",
            VI to "Không quyền internet, không thu thập dữ liệu",
            TH to "ไม่ขอสิทธิ์อินเทอร์เน็ต ไม่เก็บข้อมูล",
            ID to "Tanpa izin internet, tanpa pengumpulan data",
            HI to "इंटरनेट अनुमति नहीं, कोई डेटा संग्रह नहीं",
            AR to "بدون إذن إنترنت ولا جمع بيانات"
        ),
        "plus_f_lang" to mapOf(
            KO to "14개 언어", EN to "14 languages", JA to "14言語", ZH to "14 种语言",
            ES to "14 idiomas", FR to "14 langues", DE to "14 Sprachen", RU to "14 языков",
            PT to "14 idiomas", VI to "14 ngôn ngữ", TH to "14 ภาษา", ID to "14 bahasa",
            HI to "14 भाषाएँ", AR to "14 لغة"
        ),
        "plus_price" to mapOf(
            KO to "%d원", EN to "₩%d", JA to "%dウォン", ZH to "%d韩元",
            ES to "%d ₩", FR to "%d ₩", DE to "%d ₩", RU to "%d ₩",
            PT to "%d ₩", VI to "%d ₩", TH to "%d วอน", ID to "%d ₩",
            HI to "%d ₩", AR to "%d ₩"
        ),
        "plus_once" to mapOf(
            KO to "한 번 결제로 평생 프리미엄. 앞으로 나오는 업데이트도 전부 포함입니다.",
            EN to "Pay once, premium for life. Every future update is included.",
            JA to "支払いは一度きり。毎月かかるものではありません。",
            ZH to "一次性付费，不是每月订阅。",
            ES to "Pago único. No es una suscripción mensual.",
            FR to "Paiement unique. Ce n'est pas un abonnement.",
            DE to "Einmalig. Kein monatliches Abo.",
            RU to "Оплата один раз. Не подписка.",
            PT to "Pagamento único. Não é assinatura mensal.",
            VI to "Trả một lần. Không phải thuê bao hằng tháng.",
            TH to "จ่ายครั้งเดียว ไม่ใช่รายเดือน",
            ID to "Sekali bayar. Bukan langganan bulanan.",
            HI to "एक ही बार भुगतान। मासिक सदस्यता नहीं।",
            AR to "الدفع مرة واحدة. ليس اشتراكًا شهريًا."
        ),
        /*
         * ✂️ **"가지고 계십니다 — 전부 열려 있습니다" 에서 줄였다**
         *    (2026-08-18 사용자: *"프리미엄 이용 중 으로"*).
         *
         * 옛 문구는 **번역투**였다. 산 사람에게 필요한 것은 "지금 프리미엄이다"
         * 한 마디뿐인데, 설명을 덧붙이니 오히려 무슨 말인지 흐려졌다.
         * 다른 언어도 같은 길이로 맞춘다 — 한국어만 줄이면 화면이 언어마다 달라진다.
         */
        "plus_owned" to mapOf(
            KO to "✓ 프리미엄 이용 중", EN to "✓ Premium active",
            JA to "✓ プレミアム利用中", ZH to "✓ 高级版使用中",
            ES to "✓ Premium activo", FR to "✓ Premium actif",
            DE to "✓ Premium aktiv", RU to "✓ Premium активен",
            PT to "✓ Premium ativo", VI to "✓ Đang dùng Premium",
            TH to "✓ ใช้งาน Premium อยู่", ID to "✓ Premium aktif",
            HI to "✓ प्रीमियम चालू", AR to "✓ بريميوم مُفعّل"
        ),
        "plus_trial_over" to mapOf(
            KO to "체험 기간이 끝났습니다",
            EN to "The trial has ended",
            JA to "お試し期間は終了しました",
            ZH to "体验期已结束",
            ES to "La prueba ha terminado",
            FR to "L'essai est terminé",
            DE to "Die Testphase ist beendet",
            RU to "Пробный период закончился",
            PT to "O período de teste terminou",
            VI to "Thời gian dùng thử đã kết thúc",
            TH to "ช่วงทดลองใช้สิ้นสุดแล้ว",
            ID to "Masa uji coba telah berakhir",
            HI to "ट्रायल अवधि समाप्त हो गई",
            AR to "انتهت الفترة التجريبية"
        ),
        // 🖱️ 2026-08-17 에 **'값·결제'를 이름에 넣었다** (사용자: *"결제도 정확히
        //    어디인지 써서 어디를 터치하는지 알려줄 수 있게"*).
        //    예전 말("무엇이 들어 있는지 보기")로는 **여기가 사는 자리인 줄 모른다** —
        //    사고 싶어진 사람이 어디를 눌러야 할지 앱 안을 헤매게 된다.
        /*
         * 📏 **띠를 짧게** (2026-08-18 사용자가 화면에 밑줄을 그으며: *"길어.
         *    결제 모든 기능 1000원"*).
         *
         * 그전 띠는 네 토막이라 두 줄로 넘어갔다 —
         * *"지금은 전 기능 체험 중"* + *"30일 남음"* + *"무엇이 들어 있는지"* + *"값 보기"*.
         * 두 토막으로 줄이고, 대신 **값을 그 자리에 넣는다.**
         * 누르기 전에 얼마인지 알면 "눌러도 되나" 하는 망설임이 사라진다.
         */
        "plus_trial_short" to mapOf(
            KO to "체험 %d일 남음", EN to "Trial · %d days left",
            JA to "お試し 残り%d日", ZH to "体验剩余 %d 天",
            ES to "Prueba · %d días", FR to "Essai · %d jours",
            DE to "Test · noch %d Tage", RU to "Пробный · %d дн.",
            PT to "Teste · %d dias", VI to "Dùng thử · còn %d ngày",
            TH to "ทดลอง · เหลือ %d วัน", ID to "Uji coba · %d hari",
            HI to "ट्रायल · %d दिन", AR to "تجربة · %d يومًا"
        ),
        /*
         * ⚠️ `%s` 는 **플레이가 준 값 문구**가 들어갈 자리다([Billing.priceText]).
         *    나라마다 통화가 다르므로 여기에 "1,000원"을 박으면 안 된다 —
         *    일본 손님에게 원화를 보여 주는 꼴이 된다.
         */
        /*
         * 🆓 **"기본 기능 무료"를 값과 나란히 둔다** (2026-08-18 사용자가 문구를
         *    직접 적어 줬다: *"체험 30일 남음 · 기본 기능 무료 / 전 기능 평생 ₩1,000"*).
         *
         * 값만 보이면 *"안 사면 못 쓰나"* 로 읽힌다. 이 앱은 **안 사도 멀쩡하다** —
         * 그 사실이 값과 **같은 자리에** 있어야 겁먹지 않는다.
         */
        "plus_free_basic" to mapOf(
            KO to "기본 기능 무료", EN to "Basics stay free",
            JA to "基本機能は無料", ZH to "基础功能免费",
            ES to "Lo básico es gratis", FR to "La base reste gratuite",
            DE to "Basis bleibt gratis", RU to "База — бесплатно",
            PT to "O básico é grátis", VI to "Tính năng cơ bản miễn phí",
            TH to "ฟีเจอร์พื้นฐานฟรี", ID to "Fitur dasar gratis",
            HI to "बेसिक हमेशा मुफ़्त", AR to "الأساسيات مجانية"
        ),
        /*
         * 💰 **"평생"이 빠지면 안 된다.** 값만 적으면 손님이 월정액으로 읽는다 —
         *    요즘 앱이 대개 구독이라 그렇게 보인다. 그 오해 하나가 결제를 막는다.
         * ⚠️ `%s` 는 **플레이가 준 값 문구**가 들어갈 자리다([Billing.priceText]).
         *    여기에 "₩1,000"을 박으면 일본 손님에게 원화를 보여 주는 꼴이 된다.
         */
        "plus_all_for" to mapOf(
            KO to "전 기능 평생 %s", EN to "All features, forever · %s",
            JA to "全機能 買い切り %s", ZH to "全部功能 永久 %s",
            ES to "Todo, para siempre · %s", FR to "Tout, à vie · %s",
            DE to "Alles, für immer · %s", RU to "Всё навсегда · %s",
            PT to "Tudo, para sempre · %s", VI to "Trọn bộ, trọn đời · %s",
            TH to "ทุกฟีเจอร์ ตลอดชีพ %s", ID to "Semua fitur, selamanya · %s",
            HI to "सब कुछ, हमेशा के लिए · %s", AR to "كل المزايا للأبد · %s"
        ),
        "plus_i_font" to mapOf(
            KO to "글꼴", EN to "Fonts", JA to "書体", ZH to "字体",
            ES to "Fuentes", FR to "Polices", DE to "Schriften", RU to "Шрифты",
            PT to "Fontes", VI to "Phông chữ", TH to "ฟอนต์", ID to "Font",
            HI to "फ़ॉन्ट", AR to "خطوط"
        ),
        "plus_i_shape" to mapOf(
            KO to "메모지 모양", EN to "Paper shapes", JA to "メモ用紙の形", ZH to "便签形状",
            ES to "Formas de papel", FR to "Formes de papier", DE to "Zettelformen",
            RU to "Формы листка", PT to "Formas de papel", VI to "Hình giấy nhớ",
            TH to "รูปทรงกระดาษ", ID to "Bentuk kertas", HI to "काग़ज़ के आकार",
            AR to "أشكال الورقة"
        ),
        "plus_i_sticker" to mapOf(
            KO to "스티커", EN to "Stickers", JA to "ステッカー", ZH to "贴纸",
            ES to "Pegatinas", FR to "Autocollants", DE to "Sticker", RU to "Наклейки",
            PT to "Adesivos", VI to "Nhãn dán", TH to "สติกเกอร์", ID to "Stiker",
            HI to "स्टिकर", AR to "ملصقات"
        ),
        "plus_i_move" to mapOf(
            KO to "움직임", EN to "Motion", JA to "動き", ZH to "动效",
            ES to "Movimiento", FR to "Mouvement", DE to "Bewegung", RU to "Движение",
            PT to "Movimento", VI to "Chuyển động", TH to "การเคลื่อนไหว", ID to "Gerakan",
            HI to "गति", AR to "حركة"
        ),
        "plus_i_fx" to mapOf(
            KO to "글자 효과", EN to "Text effects", JA to "文字の効果", ZH to "文字效果",
            ES to "Efectos de texto", FR to "Effets de texte", DE to "Texteffekte",
            RU to "Эффекты текста", PT to "Efeitos de texto", VI to "Hiệu ứng chữ",
            TH to "เอฟเฟกต์ตัวอักษร", ID to "Efek teks", HI to "टेक्स्ट प्रभाव",
            AR to "تأثيرات النص"
        ),
        "plus_i_alarm" to mapOf(
            KO to "알람 전부", EN to "All alarms", JA to "アラーム全部", ZH to "全部闹钟",
            ES to "Todas las alarmas", FR to "Toutes les alarmes", DE to "Alle Wecker",
            RU to "Все будильники", PT to "Todos os alarmes", VI to "Toàn bộ báo thức",
            TH to "การเตือนทั้งหมด", ID to "Semua alarm", HI to "सभी अलार्म",
            AR to "كل المنبهات"
        ),
        "plus_i_confirm" to mapOf(
            KO to "확인 메모", EN to "Confirm memos", JA to "確認メモ", ZH to "确认便签",
            ES to "Notas de confirmación", FR to "Notes à confirmer", DE to "Bestätigungsnotizen",
            RU to "Заметки с подтверждением", PT to "Notas de confirmação",
            VI to "Ghi chú xác nhận", TH to "โน้ตยืนยัน", ID to "Memo konfirmasi",
            HI to "पुष्टि मेमो", AR to "مذكرات التأكيد"
        ),
        "plus_i_drift" to mapOf(
            KO to "자리 옮김", EN to "Drift", JA to "位置ずらし", ZH to "位置微移",
            ES to "Desplazamiento", FR to "Déplacement", DE to "Versetzen",
            RU to "Смещение", PT to "Deslocamento", VI to "Dời chỗ",
            TH to "ขยับตำแหน่ง", ID to "Geser posisi", HI to "जगह बदलना",
            AR to "تغيير الموضع"
        ),
        // 🚫 "한 묶음 사기" 는 안 쓴다 (2026-08-15 사용자: "이런 표현은 안 써").
        //    '묶음'은 파는 사람의 말이지 쓰는 사람의 말이 아니다.
        //    손님이 얻는 것을 적는다 — **평생 쓴다**는 것.
        // 🖱️ **'무엇인가'가 아니라 '무엇을 하는가'로 적는다** (2026-08-17 사용자:
        //    *"결제도 정확히 어디인지 써서 어디를 터치하는지 알려줄 수 있게"*).
        //    "평생 프리미엄"은 **이름**이라 단추로 안 읽힌다 — 누르면 무슨 일이
        //    일어나는지 알 수 없다. 값까지 단추에 얹는 것은 PlusActivity 가 한다.
        "plus_buy" to mapOf(
            KO to "평생 프리미엄 구매", EN to "Buy premium for life", JA to "ずっとプレミアムを購入",
            ZH to "购买终身高级版", ES to "Comprar premium de por vida", FR to "Acheter Premium à vie",
            DE to "Premium für immer kaufen", RU to "Купить премиум навсегда",
            PT to "Comprar premium para sempre",
            VI to "Mua Premium trọn đời", TH to "ซื้อพรีเมียมตลอดชีพ", ID to "Beli premium selamanya",
            HI to "आजीवन प्रीमियम", AR to "بريميوم مدى الحياة"
        ),
        /*
         * 💳 결제를 붙이며 더한 말들 (2026-08-16).
         *
         * ⚠️ **되살리기(plus_restore) 를 빼지 말 것.** 기기를 바꾸거나 지웠다 다시 깐
         *    사람이 "또 사야 하나" 하고 멈추는 자리다. 그 자리에서 별점이 떨어진다.
         */
        /*
         * 💡 **적은 말을 보고 권하는 말** (2026-08-16, 카카오 조사에서 가져왔다).
         *    걸리는 낱말과 규칙은 [Hints] 에 있다. 여기는 화면에 뜰 문장뿐이다.
         *
         * ⚠️ 물음표로 끝낸다. **"바꿉니다"가 아니라 "바꿀까요?"** —
         *    누르기 전에는 아무것도 안 바뀐다는 것을 말투로 알려 주는 것이다.
         */
        "hint_pill" to mapOf(
            KO to "약 메모네요 — 알약 모양으로 바꿀까요?",
            EN to "Looks like meds — use the pill shape?",
            JA to "お薬のメモですね — 錠剤の形にしますか？",
            ZH to "像是吃药提醒 — 换成药丸形状？",
            ES to "¿Es sobre medicinas? Usa la forma de pastilla",
            FR to "Une note de médicaments ? Forme pilule ?",
            DE to "Medikamente? Pillenform verwenden?",
            RU to "Заметка про лекарства — форма таблетки?",
            PT to "É sobre remédio? Usar o formato de pílula?",
            VI to "Ghi chú thuốc — dùng hình viên thuốc?",
            TH to "บันทึกเรื่องยา — ใช้รูปเม็ดยาไหม?",
            ID to "Catatan obat — pakai bentuk pil?",
            HI to "दवा का नोट — गोली का आकार लें?",
            AR to "ملاحظة دواء — نستخدم شكل الحبة؟"
        ),
        "hint_check" to mapOf(
            KO to "확인할 일이네요 — 테두리와 체크를 붙일까요?",
            EN to "Something to check — add a frame and a check?",
            JA to "確認することですね — 枠とチェックを付けますか？",
            ZH to "需要确认的事 — 加上边框和对勾？",
            ES to "Algo que revisar — ¿añadir marco y marca?",
            FR to "À vérifier — ajouter cadre et coche ?",
            DE to "Zum Prüfen — Rahmen und Haken hinzufügen?",
            RU to "Нужно проверить — добавить рамку и галочку?",
            PT to "Algo a conferir — adicionar moldura e visto?",
            VI to "Việc cần kiểm tra — thêm khung và dấu tích?",
            TH to "เรื่องที่ต้องเช็ก — ใส่กรอบและเครื่องหมายถูกไหม?",
            ID to "Hal yang perlu dicek — tambah bingkai dan centang?",
            HI to "जाँचने वाली बात — फ्रेम और टिक जोड़ें?",
            AR to "شيء للتحقق — نضيف إطارًا وعلامة؟"
        ),
        "hint_party" to mapOf(
            KO to "축하할 일이네요 — 리본 배너에 반짝 하트를 얹을까요?",
            EN to "A celebration — banner with a sparkling heart?",
            JA to "お祝いですね — バナーにきらめくハートを？",
            ZH to "值得庆祝 — 用横幅加闪耀爱心？",
            ES to "Una celebración — ¿banner con corazón brillante?",
            FR to "Une fête — bannière avec cœur scintillant ?",
            DE to "Ein Anlass zum Feiern — Banner mit Glitzerherz?",
            RU to "Праздник — баннер и сверкающее сердце?",
            PT to "Uma comemoração — faixa com coração brilhante?",
            VI to "Dịp chúc mừng — dùng băng rôn và tim lấp lánh?",
            TH to "เรื่องน่ายินดี — ใช้แบนเนอร์กับหัวใจแวววาวไหม?",
            ID to "Perayaan — pakai spanduk dan hati berkilau?",
            HI to "जश्न का मौका — बैनर और चमकता दिल?",
            AR to "مناسبة سعيدة — لافتة مع قلب لامع؟"
        ),
        "hint_shopping" to mapOf(
            KO to "장 볼 목록이네요 — 포스트잇에 체크를 붙일까요?",
            EN to "A shopping list — sticky note with a check?",
            JA to "買い物リストですね — 付箋にチェックを付けますか？",
            ZH to "购物清单 — 用便利贴加对勾？",
            ES to "Lista de compras — ¿nota adhesiva con marca?",
            FR to "Liste de courses — pense-bête avec coche ?",
            DE to "Einkaufsliste — Haftnotiz mit Haken?",
            RU to "Список покупок — стикер с галочкой?",
            PT to "Lista de compras — post-it com visto?",
            VI to "Danh sách mua sắm — dùng giấy nhớ và dấu tích?",
            TH to "รายการซื้อของ — ใช้กระดาษโน้ตกับเครื่องหมายถูกไหม?",
            ID to "Daftar belanja — pakai sticky note dan centang?",
            HI to "खरीदारी की सूची — स्टिकी नोट और टिक?",
            AR to "قائمة تسوق — ورقة لاصقة مع علامة؟"
        ),
        "hint_tag" to mapOf(
            KO to "약속이네요 — 꼬리표 모양으로 붙일까요?",
            EN to "An appointment — use the tag shape?",
            JA to "予約ですね — 荷札の形にしますか？",
            ZH to "是预约 — 换成标签形状？",
            ES to "Una cita — ¿usar la forma de etiqueta?",
            FR to "Un rendez-vous — forme étiquette ?",
            DE to "Ein Termin — Anhänger-Form verwenden?",
            RU to "Запись на приём — форма бирки?",
            PT to "Um compromisso — usar o formato de etiqueta?",
            VI to "Lịch hẹn — dùng hình thẻ treo?",
            TH to "การนัดหมาย — ใช้รูปป้ายห้อยไหม?",
            ID to "Janji temu — pakai bentuk label?",
            HI to "अपॉइंटमेंट — टैग का आकार लें?",
            AR to "موعد — نستخدم شكل البطاقة؟"
        ),
        "hint_ticket" to mapOf(
            KO to "돈 낼 일이네요 — 티켓 모양으로 바꿀까요?",
            EN to "A payment — use the ticket shape?",
            JA to "支払いですね — チケットの形にしますか？",
            ZH to "是付款 — 换成票券形状？",
            ES to "Un pago — ¿usar la forma de tique?",
            FR to "Un paiement — forme ticket ?",
            DE to "Eine Zahlung — Ticket-Form verwenden?",
            RU to "Оплата — форма билета?",
            PT to "Um pagamento — usar o formato de bilhete?",
            VI to "Khoản thanh toán — dùng hình vé?",
            TH to "เรื่องจ่ายเงิน — ใช้รูปตั๋วไหม?",
            ID to "Pembayaran — pakai bentuk tiket?",
            HI to "भुगतान — टिकट का आकार लें?",
            AR to "دفعة مالية — نستخدم شكل التذكرة؟"
        ),
        "hint_bubble" to mapOf(
            KO to "말할 일이네요 — 말풍선으로 바꿀까요?",
            EN to "Something to say — use a speech bubble?",
            JA to "話すことですね — 吹き出しにしますか？",
            ZH to "要说的事 — 换成对话气泡？",
            ES to "Algo que decir — ¿usar un bocadillo?",
            FR to "Quelque chose à dire — bulle de dialogue ?",
            DE to "Etwas zu sagen — Sprechblase verwenden?",
            RU to "Нужно позвонить — форма облачка?",
            PT to "Algo a dizer — usar um balão de fala?",
            VI to "Việc cần nói — dùng bong bóng thoại?",
            TH to "เรื่องที่ต้องพูด — ใช้ลูกโป่งคำพูดไหม?",
            ID to "Hal untuk dibicarakan — pakai balon ucapan?",
            HI to "कुछ कहना है — स्पीच बबल लें?",
            AR to "شيء لتقوله — نستخدم فقاعة كلام؟"
        ),
        "hint_dog" to mapOf(
            KO to "강아지 메모네요 — 강아지 스티커를 붙일까요?",
            EN to "About the dog — add the puppy sticker?",
            JA to "わんちゃんのメモですね — 子犬のシールを貼りますか？",
            ZH to "关于狗狗 — 加上小狗贴纸？",
            ES to "Sobre el perro — ¿añadir la pegatina de cachorro?",
            FR to "À propos du chien — ajouter le sticker chiot ?",
            DE to "Über den Hund — Welpen-Sticker hinzufügen?",
            RU to "Про собаку — добавить наклейку щенка?",
            PT to "Sobre o cachorro — adicionar o adesivo de filhote?",
            VI to "Về chú chó — thêm nhãn cún con?",
            TH to "เรื่องน้องหมา — ติดสติกเกอร์ลูกหมาไหม?",
            ID to "Tentang anjing — tambah stiker anak anjing?",
            HI to "कुत्ते के बारे में — पिल्ले का स्टिकर जोड़ें?",
            AR to "عن الكلب — نضيف ملصق الجرو؟"
        ),
        "hint_cat" to mapOf(
            KO to "고양이 메모네요 — 고양이 스티커를 붙일까요?",
            EN to "About the cat — add the kitten sticker?",
            JA to "猫ちゃんのメモですね — 子猫のシールを貼りますか？",
            ZH to "关于猫咪 — 加上小猫贴纸？",
            ES to "Sobre el gato — ¿añadir la pegatina de gatito?",
            FR to "À propos du chat — ajouter le sticker chaton ?",
            DE to "Über die Katze — Kätzchen-Sticker hinzufügen?",
            RU to "Про кошку — добавить наклейку котёнка?",
            PT to "Sobre o gato — adicionar o adesivo de gatinho?",
            VI to "Về chú mèo — thêm nhãn mèo con?",
            TH to "เรื่องน้องแมว — ติดสติกเกอร์ลูกแมวไหม?",
            ID to "Tentang kucing — tambah stiker anak kucing?",
            HI to "बिल्ली के बारे में — बिल्ली का स्टिकर जोड़ें?",
            AR to "عن القطة — نضيف ملصق القطة الصغيرة؟"
        ),
        "hint_torn" to mapOf(
            KO to "집안일이네요 — 찢은 종이 모양으로 바꿀까요?",
            EN to "A chore — use the torn paper shape?",
            JA to "家事ですね — ちぎった紙の形にしますか？",
            ZH to "是家务 — 换成撕纸形状？",
            ES to "Una tarea de casa — ¿usar el papel rasgado?",
            FR to "Une corvée — forme papier déchiré ?",
            DE to "Hausarbeit — zerrissenes Papier verwenden?",
            RU to "Домашние дела — форма рваной бумаги?",
            PT to "Uma tarefa de casa — usar o papel rasgado?",
            VI to "Việc nhà — dùng hình giấy xé?",
            TH to "งานบ้าน — ใช้รูปกระดาษฉีกไหม?",
            ID to "Pekerjaan rumah — pakai bentuk kertas sobek?",
            HI to "घर का काम — फटा कागज़ का आकार लें?",
            AR to "عمل منزلي — نستخدم شكل الورق الممزق؟"
        ),
        "hint_heart" to mapOf(
            KO to "마음을 적으셨네요 — 모서리에 작은 하트를 놓을까요?",
            EN to "A heartfelt note — add little corner hearts?",
            JA to "気持ちのメモですね — 角に小さなハートを置きますか？",
            ZH to "是心意 — 在四角加上小爱心？",
            ES to "Una nota con cariño — ¿corazones en las esquinas?",
            FR to "Une note tendre — petits cœurs aux coins ?",
            DE to "Eine herzliche Notiz — kleine Eckherzen?",
            RU to "Тёплая заметка — сердечки по углам?",
            PT to "Uma nota carinhosa — corações nos cantos?",
            VI to "Lời nhắn tình cảm — thêm tim nhỏ ở góc?",
            TH to "ข้อความจากใจ — ใส่หัวใจเล็กที่มุมไหม?",
            ID to "Catatan penuh sayang — tambah hati kecil di sudut?",
            HI to "दिल की बात — कोनों में छोटे दिल जोड़ें?",
            AR to "ملاحظة من القلب — نضيف قلوبًا صغيرة في الزوايا؟"
        ),
        /*
         * 💳 **결제가 어디인지 말해 주는 두 줄** (2026-08-17).
         *
         * 사용자: *"결제도 정확히 어디인지 써서 어디를 터치하는지 알려줄 수 있게."*
         * 단추 아래에 **상태에 따라 하나만** 뜬다 —
         * · 살 수 있으면 [plus_buy_where] : 누르면 어디로 가는지
         * · 아직이면 [plus_buy_soon] : 왜 안 되는지
         *
         * ⚠️ 둘을 한꺼번에 띄우지 않는다. 못 사는 자리에 "결제창이 열립니다"라고
         *    적으면 그건 거짓말이 된다 — 눌렀는데 안 열리는 것이 가장 나쁘다.
         */
        "plus_buy_where" to mapOf(
            KO to "↑ 누르면 구글 플레이 결제창이 열립니다",
            EN to "↑ Tap to open the Google Play payment sheet",
            JA to "↑ 押すと Google Play の購入画面が開きます",
            ZH to "↑ 点击后打开 Google Play 付款页面",
            ES to "↑ Ábrelo para pagar en Google Play",
            FR to "↑ Ouvre le paiement Google Play",
            DE to "↑ Öffnet die Google-Play-Bezahlung",
            RU to "↑ Откроется оплата в Google Play",
            PT to "↑ Abre o pagamento no Google Play",
            VI to "↑ Mở màn hình thanh toán Google Play",
            TH to "↑ กดเพื่อเปิดหน้าชำระเงิน Google Play",
            ID to "↑ Membuka pembayaran Google Play",
            HI to "↑ दबाने पर Google Play भुगतान खुलेगा",
            AR to "↑ يفتح صفحة الدفع في Google Play"
        ),
        "plus_buy_soon" to mapOf(
            KO to "지금은 결제를 준비 중입니다 — 스토어에 상품이 올라가면 여기서 살 수 있습니다",
            EN to "Payment is being set up — you'll be able to buy here once the store listing is live",
            JA to "現在、決済を準備中です — ストアに商品が並べばここで購入できます",
            ZH to "支付正在准备中 — 商品上架后即可在此购买",
            ES to "Estamos preparando el pago: podrás comprar aquí cuando esté publicado",
            FR to "Le paiement est en préparation : l'achat sera possible ici",
            DE to "Die Bezahlung wird eingerichtet – dann kaufen Sie hier",
            RU to "Оплата настраивается — купить можно будет здесь",
            PT to "O pagamento está sendo preparado — a compra será aqui",
            VI to "Đang thiết lập thanh toán — bạn sẽ mua được ở đây",
            TH to "กำลังเตรียมระบบชำระเงิน — จะซื้อได้ที่นี่",
            ID to "Pembayaran sedang disiapkan — nanti bisa beli di sini",
            HI to "भुगतान तैयार हो रहा है — खरीद यहीं होगी",
            AR to "يجري تجهيز الدفع — سيكون الشراء من هنا"
        ),
        "plus_thanks" to mapOf(
            KO to "고맙습니다. 프리미엄이 켜졌습니다.",
            EN to "Thank you. Premium is on.",
            JA to "ありがとうございます。プレミアムが有効になりました。",
            ZH to "谢谢。高级版已开启。",
            ES to "Gracias. Premium está activado.",
            FR to "Merci. Premium est activé.",
            DE to "Danke. Premium ist aktiviert.",
            RU to "Спасибо. Премиум включён.",
            PT to "Obrigado. O Premium está ativo.",
            VI to "Cảm ơn bạn. Premium đã bật.",
            TH to "ขอบคุณครับ เปิดใช้พรีเมียมแล้ว",
            ID to "Terima kasih. Premium sudah aktif.",
            HI to "धन्यवाद। प्रीमियम चालू हो गया।",
            AR to "شكرًا لك. تم تفعيل بريميوم."
        ),
        // (plus_owned 는 위 865줄에 이미 있다 — 그것을 쓴다. 검사가 중복을 잡아 줬다)
        "plus_restore" to mapOf(
            KO to "이미 사셨나요? 되살리기",
            EN to "Already bought? Restore",
            JA to "購入済みですか？ 復元する",
            ZH to "已购买？恢复购买",
            ES to "¿Ya lo compraste? Restaurar",
            FR to "Déjà acheté ? Restaurer",
            DE to "Schon gekauft? Wiederherstellen",
            RU to "Уже купили? Восстановить",
            PT to "Já comprou? Restaurar",
            VI to "Đã mua rồi? Khôi phục",
            TH to "ซื้อไปแล้ว? กู้คืน",
            ID to "Sudah beli? Pulihkan",
            HI to "पहले खरीदा है? पुनर्स्थापित करें",
            AR to "اشتريته من قبل؟ استعادة"
        ),
        // ⚠️ 이 말은 **아직 쓴다.** 결제를 붙였어도 플레이가 상품을 못 읽는 자리가 있다 —
        //    옆으로 설치한 시험판, 상품 등록 전, 플레이가 없는 폰. 그때 사실대로 말한다.
        /*
         * 🔁 **다시 썼다** (2026-08-18). 옛 문구는 *"아직 결제를 붙이지 않았습니다.
         *    체험 기간이라 지금은 전부 그냥 쓰실 수 있습니다."* 였다.
         *
         * **이제 결제가 붙어 있다.** 그런데 이 문구는 사는 단추를 눌렀는데
         * [Billing.buy] 가 창을 못 띄웠을 때 뜬다 — 옆으로 설치한 시험판이거나,
         * 플레이가 점검 중이거나, 상품을 아직 못 읽었을 때다.
         * 그 상황에서 *"결제를 안 붙였다"* 고 말하면 **사실이 아니고**,
         * 손님은 "그럼 언제 붙이나" 하고 기다리게 된다.
         * → **지금 안 되는 이유가 아니라 다음에 할 일**을 말한다.
         */
        "plus_not_yet" to mapOf(
            KO to "지금은 결제창을 열 수 없습니다. 잠시 뒤 다시 눌러 주세요.",
            EN to "Can't open checkout right now. Please try again in a moment.",
            JA to "今は購入画面を開けません。少し経ってからもう一度お試しください。",
            ZH to "暂时无法打开付款页面，请稍后再试。",
            ES to "Ahora no se puede abrir el pago. Inténtalo de nuevo en un momento.",
            FR to "Impossible d'ouvrir le paiement pour l'instant. Réessayez dans un instant.",
            DE to "Bezahlvorgang lässt sich gerade nicht öffnen. Bitte gleich noch einmal versuchen.",
            RU to "Сейчас не удаётся открыть оплату. Попробуйте ещё раз чуть позже.",
            PT to "Não é possível abrir o pagamento agora. Tente novamente em instantes.",
            VI to "Hiện chưa mở được thanh toán. Vui lòng thử lại sau giây lát.",
            TH to "ยังเปิดหน้าชำระเงินไม่ได้ตอนนี้ กรุณาลองอีกครั้งในอีกสักครู่",
            ID to "Belum bisa membuka pembayaran. Coba lagi sebentar lagi.",
            HI to "अभी भुगतान नहीं खुल पा रहा। कृपया थोड़ी देर बाद फिर आज़माएँ।",
            AR to "تعذّر فتح الدفع الآن. حاول مرة أخرى بعد قليل."
        ),
        "plus_free_note" to mapOf(
            KO to "체험 기간에는 아무것도 잠기지 않습니다. 먼저 써 보시고 정하세요.",
            EN to "Nothing is locked during the trial. Try it first, then decide.",
            JA to "お試し期間中は何もロックされません。まず使ってから決めてください。",
            ZH to "体验期内不会锁定任何功能。先用用看再决定。",
            ES to "Nada se bloquea durante la prueba. Pruébalo primero y luego decide.",
            FR to "Rien n'est bloqué pendant l'essai. Essayez d'abord, décidez ensuite.",
            DE to "Während der Testphase ist nichts gesperrt. Erst ausprobieren, dann entscheiden.",
            RU to "Во время пробного периода ничего не заблокировано. Сначала попробуйте.",
            PT to "Nada fica bloqueado durante o teste. Experimente primeiro e depois decida.",
            VI to "Trong thời gian dùng thử không có gì bị khoá. Cứ dùng thử rồi hãy quyết định.",
            TH to "ช่วงทดลองใช้ไม่มีอะไรถูกล็อก ลองใช้ก่อนแล้วค่อยตัดสินใจ",
            ID to "Tidak ada yang dikunci selama uji coba. Coba dulu, baru putuskan.",
            HI to "ट्रायल के दौरान कुछ भी लॉक नहीं है। पहले आज़माइए, फिर तय कीजिए।",
            AR to "لا شيء مقفل خلال التجربة. جرّبه أولًا ثم قرّر."
        ),
        // 🗒️ 메모지 모양 (2026-08-15) — 꾸미기 중 체감이 가장 큰 갈래
        "shape" to mapOf(
            KO to "메모지 모양", EN to "Paper shape", JA to "メモ用紙の形", ZH to "便签形状",
            ES to "Forma del papel", FR to "Forme du papier", DE to "Zettelform",
            RU to "Форма листка", PT to "Forma do papel", VI to "Hình giấy nhớ",
            TH to "รูปทรงกระดาษ", ID to "Bentuk kertas", HI to "काग़ज़ का आकार",
            AR to "شكل الورقة"
        ),
        "shape_desc" to mapOf(
            KO to "종이 색은 글자가 잘 보이도록 저절로 정해집니다",
            EN to "The paper color is chosen automatically so the text stays readable",
            JA to "紙の色は文字が読みやすいように自動で決まります",
            ZH to "纸张颜色会自动选择，确保文字清晰",
            ES to "El color del papel se elige solo para que el texto se lea bien",
            FR to "La couleur du papier est choisie pour garder le texte lisible",
            DE to "Die Papierfarbe wird automatisch lesbar gewählt",
            RU to "Цвет бумаги подбирается сам, чтобы текст читался",
            PT to "A cor do papel é escolhida sozinha para o texto ficar legível",
            VI to "Màu giấy tự chọn để chữ luôn dễ đọc",
            TH to "สีกระดาษถูกเลือกให้อัตโนมัติเพื่อให้อ่านง่าย",
            ID to "Warna kertas dipilih otomatis agar teks tetap terbaca",
            HI to "काग़ज़ का रंग अपने आप चुना जाता है ताकि लिखा पढ़ा जा सके",
            AR to "يُختار لون الورقة تلقائيًا ليبقى النص واضحًا"
        ),
        "shape_postit" to mapOf(
            KO to "귀 접힌 종이", EN to "Folded note", JA to "角折れメモ", ZH to "折角便签",
            ES to "Nota doblada", FR to "Note pliée", DE to "Geknickter Zettel", RU to "Загнутый листок",
            PT to "Nota dobrada", VI to "Giấy gấp góc", TH to "กระดาษพับมุม", ID to "Kertas terlipat",
            HI to "मुड़ा काग़ज़", AR to "ورقة مطوية"
        ),
        "shape_memo" to mapOf(
            KO to "크림 메모", EN to "Cream note", JA to "クリームメモ", ZH to "米色便签",
            ES to "Nota crema", FR to "Note crème", DE to "Cremezettel", RU to "Кремовый листок",
            PT to "Nota creme", VI to "Giấy kem", TH to "โน้ตครีม", ID to "Memo krem",
            HI to "क्रीम नोट", AR to "مذكرة كريمية"
        ),
        "shape_bubble" to mapOf(
            KO to "말풍선", EN to "Bubble", JA to "吹き出し", ZH to "气泡",
            ES to "Bocadillo", FR to "Bulle", DE to "Blase", RU to "Облачко",
            PT to "Balão", VI to "Bong bóng", TH to "บับเบิล", ID to "Balon",
            HI to "बबल", AR to "فقاعة"
        ),
        "shape_torn" to mapOf(
            KO to "찢은 종이", EN to "Torn paper", JA to "ちぎった紙", ZH to "撕纸",
            ES to "Papel rasgado", FR to "Papier déchiré", DE to "Abgerissen",
            RU to "Оторванный лист", PT to "Papel rasgado", VI to "Giấy xé",
            TH to "กระดาษฉีก", ID to "Kertas sobek", HI to "फटा काग़ज़", AR to "ورق ممزّق"
        ),
        "shape_cloud" to mapOf(
            KO to "생각풍선", EN to "Thought bubble", JA to "思考の吹き出し", ZH to "思考气泡",
            ES to "Globo de pensamiento", FR to "Bulle de pensée", DE to "Gedankenblase", RU to "Облако мыслей",
            PT to "Balão de pensamento", VI to "Bong bóng suy nghĩ", TH to "บับเบิลความคิด", ID to "Balon pikiran",
            HI to "विचार बबल", AR to "فقاعة تفكير"
        ),
        "shape_tag" to mapOf(
            KO to "꼬리표", EN to "Tag", JA to "タグ", ZH to "标签",
            ES to "Etiqueta", FR to "Étiquette", DE to "Anhänger", RU to "Ярлык",
            PT to "Etiqueta", VI to "Nhãn treo", TH to "ป้ายห้อย", ID to "Label",
            HI to "टैग", AR to "بطاقة"
        ),
        // 🖼️ 네모 종이가 아닌 것들 (2026-08-15 사용자: "네모칸에 구애받지 말고").
        //    테만·점선 테·밑줄은 **속을 안 칠한다** — 뒤가 100% 다 보인다
        "shape_pill" to mapOf(
            KO to "알약", EN to "Pill", JA to "カプセル", ZH to "胶囊形",
            ES to "Cápsula", FR to "Gélule", DE to "Kapsel", RU to "Капсула",
            PT to "Cápsula", VI to "Viên nhộng", TH to "แคปซูล", ID to "Kapsul",
            HI to "कैप्सूल", AR to "كبسولة"
        ),
        "shape_frame" to mapOf(
            KO to "금테 라벨", EN to "Gold label", JA to "金縁ラベル", ZH to "金边标签",
            ES to "Etiqueta dorada", FR to "Étiquette dorée", DE to "Goldetikett", RU to "Золотая этикетка",
            PT to "Etiqueta dourada", VI to "Nhãn viền vàng", TH to "ป้ายขอบทอง", ID to "Label emas",
            HI to "सुनहरा लेबल", AR to "بطاقة ذهبية"
        ),
        "shape_dash" to mapOf(
            KO to "점선 카드", EN to "Dashed card", JA to "点線カード", ZH to "虚线卡片",
            ES to "Tarjeta punteada", FR to "Carte pointillée", DE to "Gestrichelte Karte", RU to "Пунктирная карточка",
            PT to "Cartão tracejado", VI to "Thẻ nét đứt", TH to "การ์ดเส้นประ", ID to "Kartu garis putus",
            HI to "बिंदुदार कार्ड", AR to "بطاقة متقطّعة"
        ),
        "shape_wave" to mapOf(
            KO to "물결 액자", EN to "Wavy frame", JA to "波形フレーム", ZH to "波浪边框",
            ES to "Marco ondulado", FR to "Cadre ondulé", DE to "Wellenrahmen", RU to "Волнистая рамка",
            PT to "Moldura ondulada", VI to "Khung gợn sóng", TH to "กรอบหยัก", ID to "Bingkai bergelombang",
            HI to "लहरदार फ़्रेम", AR to "إطار متموّج"
        ),
        "shape_under" to mapOf(
            KO to "밑줄", EN to "Underline", JA to "下線", ZH to "下划线",
            ES to "Subrayado", FR to "Souligné", DE to "Unterstrich", RU to "Подчёркивание",
            PT to "Sublinhado", VI to "Gạch chân", TH to "ขีดเส้นใต้", ID to "Garis bawah",
            HI to "रेखांकन", AR to "تسطير"
        ),
        // 💗 2026-08-15 에 여섯을 더 넣었다 (사용자: "이 메모장을 하트 하나 만들어 봐",
        //    "메모지 모양도 다른 거 추가해 봐"). 네모가 아예 아닌 것 + 문구점 느낌
        "shape_heart" to mapOf(
            KO to "하트", EN to "Heart", JA to "ハート", ZH to "爱心",
            ES to "Corazón", FR to "Cœur", DE to "Herz", RU to "Сердце",
            PT to "Coração", VI to "Trái tim", TH to "หัวใจ", ID to "Hati",
            HI to "दिल", AR to "قلب"
        ),
        "shape_ticket" to mapOf(
            KO to "티켓", EN to "Ticket", JA to "チケット", ZH to "票券",
            ES to "Entrada", FR to "Ticket", DE to "Ticket", RU to "Билет",
            PT to "Bilhete", VI to "Vé", TH to "ตั๋ว", ID to "Tiket",
            HI to "टिकट", AR to "تذكرة"
        ),
        "shape_banner" to mapOf(
            KO to "리본 배너", EN to "Banner", JA to "バナー", ZH to "飘带",
            ES to "Banderola", FR to "Banderole", DE to "Banner", RU to "Лента",
            PT to "Faixa", VI to "Băng rôn", TH to "แบนเนอร์", ID to "Spanduk",
            HI to "बैनर", AR to "لافتة"
        ),
        "shape_double" to mapOf(
            KO to "두 겹 테", EN to "Double line", JA to "二重枠", ZH to "双线框",
            ES to "Doble línea", FR to "Double trait", DE to "Doppelrahmen", RU to "Двойная рамка",
            PT to "Linha dupla", VI to "Viền đôi", TH to "กรอบสองชั้น", ID to "Garis ganda",
            HI to "दोहरी रेखा", AR to "إطار مزدوج"
        ),
        // 💕 2026-08-16 에 'ㄱ자 모서리' 에서 **모서리 하트**로 바뀌었다
        //    (사용자: "모서리만 변경으로 모서리에 작은 하트로 대신해").
        //    이름도 같이 바꾼다 — 이름이 옛것이면 목록에서 무엇인지 알 수가 없다.
        "shape_corner" to mapOf(
            KO to "모서리 하트", EN to "Corner hearts", JA to "角にハート", ZH to "四角爱心",
            ES to "Corazones en esquinas", FR to "Cœurs aux coins",
            DE to "Herzen in den Ecken", RU to "Сердечки по углам",
            PT to "Corações nos cantos", VI to "Trái tim ở góc",
            TH to "หัวใจที่มุม", ID to "Hati di sudut",
            HI to "कोनों में दिल", AR to "قلوب في الزوايا"
        ),
        "shape_thought" to mapOf(
            KO to "분홍 말풍선", EN to "Pink bubble", JA to "ピンクの吹き出し", ZH to "粉色对话框",
            ES to "Bocadillo rosa", FR to "Bulle rose", DE to "Rosa Sprechblase", RU to "Розовое облачко",
            PT to "Balão rosa", VI to "Bong bóng hồng", TH to "บับเบิลชมพู", ID to "Balon merah muda",
            HI to "गुलाबी बबल", AR to "فقاعة وردية"
        ),
        // ⭐ 스티커 (2026-08-15) — 전부 우리가 직접 그렸다 (저작권)
        "sticker" to mapOf(
            KO to "스티커", EN to "Sticker", JA to "ステッカー", ZH to "贴纸",
            ES to "Pegatina", FR to "Autocollant", DE to "Sticker", RU to "Наклейка",
            PT to "Adesivo", VI to "Nhãn dán", TH to "สติกเกอร์", ID to "Stiker",
            HI to "स्टिकर", AR to "ملصق"
        ),
        "sticker_desc" to mapOf(
            KO to "메모 왼쪽에 작은 그림을 붙입니다",
            EN to "Puts a small mark on the left of the memo",
            JA to "メモの左に小さな絵を付けます",
            ZH to "在便签左侧加上小图案",
            ES to "Pone un dibujito a la izquierda de la nota",
            FR to "Ajoute un petit motif à gauche de la note",
            DE to "Setzt ein kleines Bild links an die Notiz",
            RU to "Ставит маленький значок слева от заметки",
            PT to "Coloca um desenho pequeno à esquerda da nota",
            VI to "Gắn một hình nhỏ bên trái ghi chú",
            TH to "ติดรูปเล็ก ๆ ไว้ทางซ้ายของโน้ต",
            ID to "Menempelkan gambar kecil di kiri memo",
            HI to "मेमो के बाईं ओर छोटा चित्र लगाता है",
            AR to "يضع رسمًا صغيرًا يسار المذكرة"
        ),
        "sticker_heart" to mapOf(
            KO to "하트", EN to "Heart", JA to "ハート", ZH to "爱心",
            ES to "Corazón", FR to "Cœur", DE to "Herz", RU to "Сердце",
            PT to "Coração", VI to "Trái tim", TH to "หัวใจ", ID to "Hati",
            HI to "दिल", AR to "قلب"
        ),
        "sticker_star" to mapOf(
            KO to "별", EN to "Star", JA to "星", ZH to "星星",
            ES to "Estrella", FR to "Étoile", DE to "Stern", RU to "Звезда",
            PT to "Estrela", VI to "Ngôi sao", TH to "ดาว", ID to "Bintang",
            HI to "तारा", AR to "نجمة"
        ),
        "sticker_sparkle" to mapOf(
            KO to "반짝", EN to "Sparkle", JA to "キラキラ", ZH to "闪耀",
            ES to "Destello", FR to "Étincelle", DE to "Funkeln", RU to "Блеск",
            PT to "Brilho", VI to "Lấp lánh", TH to "ประกาย", ID to "Kilau",
            HI to "चमक", AR to "بريق"
        ),
        "sticker_check" to mapOf(
            KO to "체크", EN to "Check", JA to "チェック", ZH to "对勾",
            ES to "Marca", FR to "Coche", DE to "Häkchen", RU to "Галочка",
            PT to "Visto", VI to "Dấu tích", TH to "เครื่องหมายถูก", ID to "Centang",
            HI to "चेक", AR to "علامة صح"
        ),
        "sticker_flower" to mapOf(
            KO to "꽃", EN to "Flower", JA to "花", ZH to "花朵",
            ES to "Flor", FR to "Fleur", DE to "Blume", RU to "Цветок",
            PT to "Flor", VI to "Bông hoa", TH to "ดอกไม้", ID to "Bunga",
            HI to "फूल", AR to "زهرة"
        ),
        "sticker_ribbon" to mapOf(
            KO to "리본", EN to "Ribbon", JA to "リボン", ZH to "蝴蝶结",
            ES to "Lazo", FR to "Ruban", DE to "Schleife", RU to "Бантик",
            PT to "Laço", VI to "Nơ", TH to "โบว์", ID to "Pita",
            HI to "रिबन", AR to "شريطة"
        ),
        // 🐾 2026-08-15 에 늘린 다섯 (사용자: "하트나 고양이 발자국, 별 이런 거")
        "sticker_paw" to mapOf(
            KO to "고양이 발자국", EN to "Paw print", JA to "にくきゅう", ZH to "猫爪印",
            ES to "Huella de gato", FR to "Patte de chat", DE to "Pfotenabdruck", RU to "Кошачья лапка",
            PT to "Patinha", VI to "Dấu chân mèo", TH to "รอยเท้าแมว", ID to "Jejak kaki kucing",
            HI to "बिल्ली का पंजा", AR to "بصمة قطة"
        ),
        "sticker_clover" to mapOf(
            KO to "네잎클로버", EN to "Clover", JA to "四つ葉", ZH to "四叶草",
            ES to "Trébol", FR to "Trèfle", DE to "Kleeblatt", RU to "Клевер",
            PT to "Trevo", VI to "Cỏ bốn lá", TH to "โคลเวอร์", ID to "Semanggi",
            HI to "तिपतिया", AR to "برسيم"
        ),
        "sticker_moon" to mapOf(
            KO to "초승달", EN to "Moon", JA to "三日月", ZH to "月牙",
            ES to "Luna", FR to "Lune", DE to "Mond", RU to "Луна",
            PT to "Lua", VI to "Trăng lưỡi liềm", TH to "พระจันทร์", ID to "Bulan",
            HI to "चाँद", AR to "هلال"
        ),
        "sticker_crown" to mapOf(
            KO to "왕관", EN to "Crown", JA to "王冠", ZH to "皇冠",
            ES to "Corona", FR to "Couronne", DE to "Krone", RU to "Корона",
            PT to "Coroa", VI to "Vương miện", TH to "มงกุฎ", ID to "Mahkota",
            HI to "ताज", AR to "تاج"
        ),
        "sticker_butterfly" to mapOf(
            KO to "나비", EN to "Butterfly", JA to "ちょう", ZH to "蝴蝶",
            ES to "Mariposa", FR to "Papillon", DE to "Schmetterling", RU to "Бабочка",
            PT to "Borboleta", VI to "Con bướm", TH to "ผีเสื้อ", ID to "Kupu-kupu",
            HI to "तितली", AR to "فراشة"
        ),
        // 🐾 아기 동물 여섯 (2026-08-16 사용자: "스티커추가", "고양이 강아지얼굴포함 6개").
        //    이름은 **읽어 주는 기능(TalkBack)** 이 쓴다 — 화면에서는 그림으로 고른다.
        //    ⚠️ 전신과 얼굴이 같은 이름이면 읽어 줄 때 구별이 안 된다 — 얼굴은 그렇게 적는다.
        "sticker_cat" to mapOf(
            KO to "고양이", EN to "Kitten", JA to "子猫", ZH to "小猫",
            ES to "Gatito", FR to "Chaton", DE to "Kätzchen", RU to "Котёнок",
            PT to "Gatinho", VI to "Mèo con", TH to "ลูกแมว", ID to "Anak kucing",
            HI to "बिल्ली का बच्चा", AR to "قطة صغيرة"
        ),
        "sticker_dog" to mapOf(
            KO to "강아지", EN to "Puppy", JA to "子犬", ZH to "小狗",
            ES to "Cachorro", FR to "Chiot", DE to "Welpe", RU to "Щенок",
            PT to "Cachorrinho", VI to "Cún con", TH to "ลูกหมา", ID to "Anak anjing",
            HI to "पिल्ला", AR to "جرو"
        ),
        "sticker_panda" to mapOf(
            KO to "판다", EN to "Panda", JA to "パンダ", ZH to "熊猫",
            ES to "Panda", FR to "Panda", DE to "Panda", RU to "Панда",
            PT to "Panda", VI to "Gấu trúc", TH to "แพนด้า", ID to "Panda",
            HI to "पांडा", AR to "باندا"
        ),
        "sticker_otter" to mapOf(
            KO to "수달", EN to "Otter", JA to "カワウソ", ZH to "水獭",
            ES to "Nutria", FR to "Loutre", DE to "Otter", RU to "Выдра",
            PT to "Lontra", VI to "Rái cá", TH to "นาก", ID to "Berang-berang",
            HI to "ऊदबिलाव", AR to "قضاعة"
        ),
        "sticker_cat_face" to mapOf(
            KO to "고양이 얼굴", EN to "Kitten face", JA to "子猫の顔", ZH to "小猫脸",
            ES to "Cara de gatito", FR to "Tête de chaton", DE to "Kätzchengesicht",
            RU to "Мордочка котёнка", PT to "Rosto de gatinho", VI to "Mặt mèo con",
            TH to "หน้าลูกแมว", ID to "Wajah anak kucing",
            HI to "बिल्ली का चेहरा", AR to "وجه قطة صغيرة"
        ),
        "sticker_dog_face" to mapOf(
            KO to "강아지 얼굴", EN to "Puppy face", JA to "子犬の顔", ZH to "小狗脸",
            ES to "Cara de cachorro", FR to "Tête de chiot", DE to "Welpengesicht",
            RU to "Мордочка щенка", PT to "Rosto de cachorrinho", VI to "Mặt cún con",
            TH to "หน้าลูกหมา", ID to "Wajah anak anjing",
            HI to "पिल्ले का चेहरा", AR to "وجه جرو"
        ),
        // 🐾 얼굴 여섯 (2026-08-17 사용자: "추가 스티커").
        //    앞의 넷과 같은 갈래를 더 채운 것 — 종이 다르면 고르는 재미가 생긴다.
        //    이름은 **읽어 주는 기능(TalkBack)** 이 쓴다. 화면에서는 그림으로 고른다.
        "sticker_otter_face" to mapOf(
            KO to "수달 얼굴",
            EN to "Otter face",
            JA to "カワウソの顔",
            ZH to "水獭脸",
            ES to "Cara de nutria",
            FR to "Tête de loutre",
            DE to "Ottergesicht",
            RU to "Мордочка выдры",
            PT to "Rosto de lontra",
            VI to "Mặt rái cá",
            TH to "หน้านาก",
            ID to "Wajah berang-berang",
            HI to "ऊदबिलाव का चेहरा",
            AR to "وجه قضاعة"
        ),
        "sticker_panda_face" to mapOf(
            KO to "판다 얼굴",
            EN to "Panda face",
            JA to "パンダの顔",
            ZH to "熊猫脸",
            ES to "Cara de panda",
            FR to "Tête de panda",
            DE to "Pandagesicht",
            RU to "Мордочка панды",
            PT to "Rosto de panda",
            VI to "Mặt gấu trúc",
            TH to "หน้าแพนด้า",
            ID to "Wajah panda",
            HI to "पांडा का चेहरा",
            AR to "وجه باندا"
        ),
        "sticker_cat_siam" to mapOf(
            KO to "샴 고양이",
            EN to "Siamese cat",
            JA to "シャム猫",
            ZH to "暹罗猫",
            ES to "Gato siamés",
            FR to "Chat siamois",
            DE to "Siamkatze",
            RU to "Сиамская кошка",
            PT to "Gato siamês",
            VI to "Mèo Xiêm",
            TH to "แมวสยาม",
            ID to "Kucing siam",
            HI to "स्याम बिल्ली",
            AR to "قطة سيامية"
        ),
        "sticker_cat_black" to mapOf(
            KO to "검은 고양이",
            EN to "Black cat",
            JA to "黒猫",
            ZH to "黑猫",
            ES to "Gato negro",
            FR to "Chat noir",
            DE to "Schwarze Katze",
            RU to "Чёрная кошка",
            PT to "Gato preto",
            VI to "Mèo đen",
            TH to "แมวดำ",
            ID to "Kucing hitam",
            HI to "काली बिल्ली",
            AR to "قطة سوداء"
        ),
        "sticker_dog_golden" to mapOf(
            KO to "골든 리트리버",
            EN to "Golden retriever",
            JA to "ゴールデンレトリバー",
            ZH to "金毛寻回犬",
            ES to "Golden retriever",
            FR to "Golden retriever",
            DE to "Golden Retriever",
            RU to "Золотистый ретривер",
            PT to "Golden retriever",
            VI to "Chó golden retriever",
            TH to "โกลเด้นรีทรีฟเวอร์",
            ID to "Golden retriever",
            HI to "गोल्डन रिट्रीवर",
            AR to "غولدن ريتريفر"
        ),
        "sticker_dog_white" to mapOf(
            KO to "흰 강아지",
            EN to "White puppy",
            JA to "白い子犬",
            ZH to "白色小狗",
            ES to "Cachorro blanco",
            FR to "Chiot blanc",
            DE to "Weißer Welpe",
            RU to "Белый щенок",
            PT to "Filhote branco",
            VI to "Cún trắng",
            TH to "ลูกหมาขาว",
            ID to "Anak anjing putih",
            HI to "सफ़ेद पिल्ला",
            AR to "جرو أبيض"
        ),
        "sticker_heart_sparkle" to mapOf(
            KO to "반짝 하트", EN to "Sparkling heart", JA to "きらめくハート", ZH to "闪耀爱心",
            ES to "Corazón brillante", FR to "Cœur scintillant", DE to "Funkelndes Herz",
            RU to "Сияющее сердце", PT to "Coração brilhante", VI to "Trái tim lấp lánh",
            TH to "หัวใจประกาย", ID to "Hati berkilau", HI to "चमकता दिल", AR to "قلب متلألئ"
        ),
        // 💳 프리미엄 (2026-08-13 사용자: "유료라고 하지 말고 일부 기능 프리미엄
        //    이런 문구로"). 화면에는 '유료'라는 말을 쓰지 않는다 — 값을 먼저 말하면
        //    기능이 안 보이고 값만 보인다. 지금은 두 달 체험이라 잠기지도 않는다.
        "plus_only" to mapOf(
            KO to "프리미엄 기능이에요",
            EN to "Premium feature",
            JA to "プレミアム機能です",
            ZH to "高级功能",
            ES to "Función premium",
            FR to "Fonction premium",
            DE to "Premium-Funktion",
            RU to "Премиум-функция",
            PT to "Recurso premium",
            VI to "Tính năng premium",
            TH to "ฟีเจอร์พรีเมียม",
            ID to "Fitur premium",
            HI to "प्रीमियम सुविधा",
            AR to "ميزة مميزة"
        ),
        // 체험 중에 **미리** 알려 주는 줄. 두 달 뒤에 처음 알면 배신감이지만,
        // 첫날부터 알고 있으면 그냥 정보다. 자물쇠 그림은 쓰지 않는다.
        // ✅ 확인 메모
        "confirm" to mapOf(
            KO to "확인 받기 (가스불·문단속처럼)", EN to "Ask me to confirm",
            JA to "確認をもらう", ZH to "需要确认",
            ES to "Pedir confirmación", FR to "Demander confirmation",
            DE to "Bestätigung verlangen", RU to "Просить подтверждение",
            PT to "Pedir confirmação", VI to "Yêu cầu xác nhận",
            TH to "ขอการยืนยัน", ID to "Minta konfirmasi",
            HI to "पुष्टि मांगें", AR to "اطلب التأكيد"
        ),
        "confirm_off" to mapOf(
            KO to "안 씀", EN to "Off", JA to "使わない", ZH to "不用",
            ES to "No", FR to "Non", DE to "Aus", RU to "Выкл",
            PT to "Não", VI to "Tắt", TH to "ไม่ใช้", ID to "Mati",
            HI to "बंद", AR to "إيقاف"
        ),
        "confirm_once" to mapOf(
            KO to "한 번만", EN to "Once", JA to "一度だけ", ZH to "只一次",
            ES to "Una vez", FR to "Une fois", DE to "Einmal", RU to "Один раз",
            PT to "Uma vez", VI to "Một lần", TH to "ครั้งเดียว", ID to "Sekali",
            HI to "एक बार", AR to "مرة واحدة"
        ),
        "confirm_daily" to mapOf(
            KO to "매일 다시", EN to "Every day", JA to "毎日", ZH to "每天",
            ES to "Cada día", FR to "Chaque jour", DE to "Täglich", RU to "Каждый день",
            PT to "Todo dia", VI to "Mỗi ngày", TH to "ทุกวัน", ID to "Setiap hari",
            HI to "हर दिन", AR to "كل يوم"
        ),
        "confirm_blink" to mapOf(
            KO to "깜박임", EN to "Blink", JA to "点滅", ZH to "闪烁",
            ES to "Parpadeo", FR to "Clignotement", DE to "Blinken", RU to "Мигание",
            PT to "Piscar", VI to "Nhấp nháy", TH to "กะพริบ", ID to "Berkedip",
            HI to "झपकना", AR to "وميض"
        ),
        "confirm_hint" to mapOf(
            KO to "확인할 때까지 깜박이며 자리를 옮깁니다. 누르면 시각이 남습니다",
            EN to "It blinks and shifts until you tap it. Tapping stamps the time",
            JA to "確認するまで点滅し位置が動きます。タップすると時刻が残ります",
            ZH to "确认前会闪烁并移动位置。点击后会留下时间",
            ES to "Parpadea y se mueve hasta que lo tocas. Al tocarlo queda la hora",
            FR to "Il clignote et bouge jusqu'à ce que vous le touchiez. L'heure est enregistrée",
            DE to "Blinkt und wandert, bis du tippst. Der Zeitpunkt bleibt stehen",
            RU to "Мигает и смещается, пока не нажмёте. Время сохранится",
            PT to "Pisca e se move até você tocar. O horário fica registrado",
            VI to "Nhấp nháy và dịch chuyển đến khi bạn chạm. Thời gian sẽ được ghi",
            TH to "จะกะพริบและขยับจนกว่าคุณจะแตะ แตะแล้วจะบันทึกเวลา",
            ID to "Berkedip dan bergeser sampai kamu ketuk. Waktunya akan tercatat",
            HI to "दबाने तक झपकता और खिसकता रहेगा। दबाने पर समय दर्ज होगा",
            AR to "يومض ويتحرك حتى تضغط عليه. الضغط يسجّل الوقت"
        ),
        "confirm_done" to mapOf(
            KO to "확인함", EN to "done", JA to "確認済み", ZH to "已确认",
            ES to "hecho", FR to "fait", DE to "erledigt", RU to "готово",
            PT to "feito", VI to "đã xong", TH to "เสร็จแล้ว", ID to "selesai",
            HI to "हो गया", AR to "تم"
        ),
        "confirmed" to mapOf(
            KO to "확인했습니다", EN to "Confirmed", JA to "確認しました", ZH to "已确认",
            ES to "Confirmado", FR to "Confirmé", DE to "Bestätigt", RU to "Подтверждено",
            PT to "Confirmado", VI to "Đã xác nhận", TH to "ยืนยันแล้ว", ID to "Dikonfirmasi",
            HI to "पुष्टि हो गई", AR to "تم التأكيد"
        ),
        "pin_channel" to mapOf(
            KO to "알림 메모", EN to "Pinned memo", JA to "メモ通知", ZH to "便签通知",
            ES to "Nota fijada", FR to "Mémo épinglé", DE to "Angeheftete Notiz",
            RU to "Закреплённая заметка", PT to "Nota fixada", VI to "Ghi chú đã ghim",
            TH to "บันทึกที่ปักหมุด", ID to "Catatan tersemat", HI to "पिन किया मेमो",
            AR to "مذكرة مثبتة"
        ),
        "pin_channel_desc" to mapOf(
            KO to "잠금화면에도 보이는 메모 알림",
            EN to "Memo notification, also visible on the lock screen",
            JA to "ロック画面にも表示されるメモ通知",
            ZH to "锁屏也可见的便签通知",
            ES to "Notificación de nota, visible en la pantalla de bloqueo",
            FR to "Notification de mémo, visible sur l'écran de verrouillage",
            DE to "Notiz-Benachrichtigung, auch auf dem Sperrbildschirm sichtbar",
            RU to "Уведомление с заметкой, видно на экране блокировки",
            PT to "Notificação de nota, visível na tela de bloqueio",
            VI to "Thông báo ghi chú, hiện cả trên màn hình khóa",
            TH to "การแจ้งเตือนบันทึก แสดงบนหน้าจอล็อกด้วย",
            ID to "Notifikasi catatan, terlihat juga di layar kunci",
            HI to "मेमो सूचना, लॉक स्क्रीन पर भी दिखती है",
            AR to "إشعار المذكرة، يظهر أيضاً على شاشة القفل"
        ),
        // ---------- 가독성: 배경이 투명하니 글자가 어디에 놓일지 알 수 없다 ----------
        "text_color" to mapOf(
            KO to "글자 색", EN to "Text color", JA to "文字色", ZH to "文字颜色",
            ES to "Color del texto", FR to "Couleur du texte", DE to "Textfarbe",
            RU to "Цвет текста", PT to "Cor do texto", VI to "Màu chữ",
            TH to "สีตัวอักษร", ID to "Warna teks", HI to "अक्षर का रंग",
            AR to "لون النص"
        ),
        "lang_auto" to mapOf(
            KO to "자동", EN to "Automatic", JA to "自動", ZH to "自动",
            ES to "Automático", FR to "Automatique", DE to "Automatisch",
            RU to "Автоматически", PT to "Automático", VI to "Tự động",
            TH to "อัตโนมัติ", ID to "Otomatis", HI to "स्वचालित", AR to "تلقائي"
        ),

        // ---------- 시간 알람 ----------
        // 사용자가 정한 두 가지 (2026-08-08): "그때 띄우기" 와 "계속 띄우고 소리".
        // "시간"이라는 이름으로는 무슨 기능인지 몰랐다 (2026-08-11 사용자:
        // "시간 알람으로 이름 변경, 무슨 기능인지 알기 쉽게") → "⏰ 알람" + 설명 한 줄
        "alarm" to mapOf(
            // 이모지 없이 (2026-08-13 사용자: "이모티 그림 빼")
            KO to "알람", EN to "Alarm", JA to "アラーム", ZH to "闹钟",
            ES to "Alarma", FR to "Alarme", DE to "Alarm", RU to "Будильник",
            PT to "Alarme", VI to "Báo thức", TH to "ปลุก", ID to "Alarm",
            HI to "अलार्म", AR to "منبّه"
        ),
        // 🎚️ 스위치 구조의 새 문구들 (2026-08-13 사용자 확정 디자인)
        "sound_alarm" to mapOf(
            KO to "소리 알림", EN to "Sound alert", JA to "音で知らせる", ZH to "声音提醒",
            ES to "Aviso sonoro", FR to "Alerte sonore", DE to "Tonsignal", RU to "Звуковой сигнал",
            PT to "Aviso sonoro", VI to "Báo bằng âm thanh", TH to "เตือนด้วยเสียง", ID to "Peringatan suara",
            HI to "ध्वनि सूचना", AR to "تنبيه صوتي"
        ),
        "text_alarm" to mapOf(
            KO to "글씨 알림", EN to "Memo alert", JA to "メモで知らせる", ZH to "便签提醒",
            ES to "Aviso de nota", FR to "Alerte mémo", DE to "Notiz-Signal", RU to "Показ заметки",
            PT to "Aviso de nota", VI to "Báo bằng ghi chú", TH to "เตือนด้วยบันทึก", ID to "Peringatan catatan",
            HI to "मेमो सूचना", AR to "تنبيه المذكرة"
        ),
        "text_alarm_desc" to mapOf(
            KO to "숨어 있다가 그 시각에 메모가 나타납니다",
            EN to "Hidden until the time, then the memo appears",
            JA to "その時刻まで隠れていて、時間になると現れます",
            ZH to "先隐藏，到时间便签就会出现",
            ES to "Oculta hasta la hora; entonces aparece",
            FR to "Cachée jusqu'à l'heure, puis elle apparaît",
            DE to "Bis zur Zeit verborgen, dann erscheint sie",
            RU to "Скрыта до времени, затем появляется",
            PT to "Oculta até a hora; então aparece",
            VI to "Ẩn đến giờ hẹn rồi mới hiện ra",
            TH to "ซ่อนไว้จนถึงเวลาแล้วจึงปรากฏ",
            ID to "Tersembunyi sampai waktunya, lalu muncul",
            HI to "समय तक छिपा रहेगा, फिर दिखेगा",
            AR to "تبقى مخفية حتى الوقت ثم تظهر"
        ),
        "sound_label" to mapOf(
            KO to "알림음", EN to "Sound", JA to "通知音", ZH to "提示音",
            ES to "Sonido", FR to "Sonnerie", DE to "Ton", RU to "Звук",
            PT to "Som", VI to "Âm báo", TH to "เสียงเตือน", ID to "Nada",
            HI to "ध्वनि", AR to "الصوت"
        ),
        "alarm_desc" to mapOf(
            KO to "정한 시각에 알려 줍니다",
            EN to "At the set time, the memo appears or rings",
            JA to "設定した時刻にメモが現れるか、音で知らせます",
            ZH to "到设定时间，便签会出现或响铃提醒",
            ES to "A la hora fijada, la nota aparece o suena",
            FR to "À l'heure choisie, le mémo apparaît ou sonne",
            DE to "Zur eingestellten Zeit erscheint die Notiz oder es klingelt",
            RU to "В заданное время заметка появится или прозвучит сигнал",
            PT to "Na hora marcada, a nota aparece ou toca",
            VI to "Đến giờ đã đặt, ghi chú hiện ra hoặc phát âm thanh",
            TH to "เมื่อถึงเวลาที่ตั้ง บันทึกจะปรากฏหรือส่งเสียงเตือน",
            ID to "Pada waktu yang diatur, catatan muncul atau berbunyi",
            HI to "तय समय पर मेमो दिखेगा या आवाज़ करेगा",
            AR to "في الوقت المحدد تظهر المذكرة أو ترنّ"
        ),
        "alarm_off" to mapOf(
            KO to "안 씀", EN to "Off", JA to "使わない", ZH to "不使用",
            ES to "No usar", FR to "Non", DE to "Aus", RU to "Выкл", PT to "Não usar",
            VI to "Không dùng", TH to "ไม่ใช้", ID to "Tidak dipakai",
            HI to "बंद", AR to "غير مستخدم"
        ),
        "alarm_show" to mapOf(
            KO to "그 시각에 나타나기", EN to "Appear at the time", JA to "その時刻に現れる",
            ZH to "到点出现", ES to "Aparecer a esa hora", FR to "Apparaître à l'heure",
            DE to "Zur Zeit erscheinen", RU to "Появиться в это время", PT to "Aparecer na hora",
            VI to "Hiện đúng giờ", TH to "ปรากฏตามเวลา", ID to "Muncul pada waktunya",
            HI to "उस समय दिखे", AR to "الظهور في الوقت"
        ),
        "alarm_sound" to mapOf(
            KO to "소리로 알리기", EN to "Ring a sound", JA to "音で知らせる",
            ZH to "响铃提醒", ES to "Avisar con sonido", FR to "Alerter par un son",
            DE to "Mit Ton melden", RU to "Звуковой сигнал", PT to "Avisar com som",
            VI to "Báo bằng âm thanh", TH to "เตือนด้วยเสียง", ID to "Beri bunyi",
            HI to "आवाज़ से बताएं", AR to "تنبيه بالصوت"
        ),
        "alarm_daily" to mapOf(
            KO to "매일", EN to "Daily", JA to "毎日", ZH to "每天",
            ES to "Diario", FR to "Chaque jour", DE to "Täglich", RU to "Каждый день",
            PT to "Diário", VI to "Hằng ngày", TH to "ทุกวัน", ID to "Setiap hari",
            HI to "रोज़", AR to "يومياً"
        ),
        "alarm_once" to mapOf(
            KO to "한 번", EN to "Once", JA to "一回", ZH to "一次",
            ES to "Una vez", FR to "Une fois", DE to "Einmal", RU to "Один раз",
            PT to "Uma vez", VI to "Một lần", TH to "ครั้งเดียว", ID to "Sekali",
            HI to "एक बार", AR to "مرة واحدة"
        ),
        "alarm_hint" to mapOf(
            KO to "메모짱이 켜져 있을 때만 울립니다",
            EN to "Only rings while MemoZzang is on",
            JA to "メモちゃんが起動中のみ鳴ります",
            ZH to "仅在便签酱开启时提醒",
            ES to "Solo suena mientras la app está activa",
            FR to "Sonne uniquement quand l'app est active",
            DE to "Klingelt nur, solange die App läuft",
            RU to "Звучит, только пока приложение включено",
            PT to "Só toca enquanto o app estiver ativo",
            VI to "Chỉ báo khi ứng dụng đang bật",
            TH to "ดังเฉพาะตอนที่แอปเปิดอยู่",
            ID to "Hanya berbunyi saat aplikasi aktif",
            HI to "ऐप चालू होने पर ही बजेगा",
            AR to "يرن فقط أثناء تشغيل التطبيق"
        ),
        "alarm_channel" to mapOf(
            KO to "메모 알람", EN to "Memo alarm", JA to "メモアラーム", ZH to "便签提醒",
            ES to "Alarma de nota", FR to "Alarme de mémo", DE to "Notiz-Alarm",
            RU to "Будильник заметки", PT to "Alarme de nota", VI to "Báo thức ghi chú",
            TH to "การเตือนบันทึก", ID to "Alarm catatan", HI to "मेमो अलार्म",
            AR to "منبه المذكرة"
        ),
        "alarm_channel_desc" to mapOf(
            KO to "정한 시각에 메모를 소리로 알립니다",
            EN to "Sounds at the time you set",
            JA to "設定した時刻に音で知らせます",
            ZH to "在设定时间以声音提醒",
            ES to "Suena a la hora que elijas",
            FR to "Sonne à l'heure choisie",
            DE to "Ertönt zur eingestellten Zeit",
            RU to "Звучит в назначенное время",
            PT to "Toca na hora escolhida",
            VI to "Báo âm vào giờ đã đặt",
            TH to "ส่งเสียงตามเวลาที่ตั้งไว้",
            ID to "Berbunyi pada waktu yang diatur",
            HI to "तय समय पर आवाज़ देता है",
            AR to "يصدر صوتاً في الوقت المحدد"
        ),

        // ---------- 모드(프리셋) ----------
        // ⚠️ '시니어'라는 말을 쓰지 않는다. 늙었다는 인상을 주면 정작 필요한 사람이 안 누른다.
        "preset" to mapOf(
            KO to "모드", EN to "Modes", JA to "モード", ZH to "模式",
            ES to "Modos", FR to "Modes", DE to "Modi", RU to "Режимы",
            PT to "Modos", VI to "Chế độ", TH to "โหมด", ID to "Mode",
            HI to "मोड", AR to "الأوضاع"
        ),
        "preset_big" to mapOf(
            KO to "큰글씨", EN to "Big text", JA to "大きい文字", ZH to "大字",
            ES to "Texto grande", FR to "Gros texte", DE to "Große Schrift",
            RU to "Крупный текст", PT to "Texto grande", VI to "Chữ lớn",
            TH to "ตัวใหญ่", ID to "Teks besar", HI to "बड़े अक्षर", AR to "خط كبير"
        ),
        "preset_hand" to mapOf(
            KO to "손글씨", EN to "Handwritten", JA to "手書き", ZH to "手写",
            ES to "Manuscrito", FR to "Manuscrit", DE to "Handschrift",
            RU to "От руки", PT to "Manuscrito", VI to "Viết tay",
            TH to "ลายมือ", ID to "Tulisan tangan", HI to "हस्तलेख", AR to "خط اليد"
        ),
        "preset_neon" to mapOf(
            KO to "형광", EN to "Highlighter", JA to "蛍光", ZH to "荧光",
            ES to "Fluorescente", FR to "Surligneur", DE to "Leuchtstift",
            RU to "Маркер", PT to "Marca-texto", VI to "Dạ quang",
            TH to "ไฮไลต์", ID to "Stabilo", HI to "हाइलाइटर", AR to "فسفوري"
        ),
        "preset_sharp" to mapOf(
            KO to "또렷", EN to "Crisp", JA to "くっきり", ZH to "清晰",
            ES to "Nítido", FR to "Net", DE to "Klar", RU to "Чёткий",
            PT to "Nítido", VI to "Sắc nét", TH to "คมชัด", ID to "Tajam",
            HI to "स्पष्ट", AR to "واضح"
        ),
        "preset_pastel" to mapOf(
            KO to "파스텔", EN to "Pastel", JA to "パステル", ZH to "柔彩",
            ES to "Pastel", FR to "Pastel", DE to "Pastell", RU to "Пастель",
            PT to "Pastel", VI to "Pastel", TH to "พาสเทล", ID to "Pastel",
            HI to "पेस्टल", AR to "باستيل"
        ),

        "custom_color" to mapOf(
            KO to "색 직접 맞추기", EN to "Pick any color", JA to "色を細かく調整",
            ZH to "自定义颜色", ES to "Elegir cualquier color", FR to "Choisir une couleur",
            DE to "Beliebige Farbe wählen", RU to "Выбрать любой цвет",
            PT to "Escolher qualquer cor", VI to "Chọn màu tùy ý",
            TH to "เลือกสีเอง", ID to "Pilih warna sendiri",
            HI to "कोई भी रंग चुनें", AR to "اختر أي لون"
        ),
        // 무지개 띠 + 밝기 (2026-08-10 사용자가 RGB 대신 '나' 안 선택)
        "hue" to mapOf(
            KO to "색", EN to "Color", JA to "色", ZH to "颜色",
            ES to "Color", FR to "Couleur", DE to "Farbe", RU to "Цвет",
            PT to "Cor", VI to "Màu", TH to "สี", ID to "Warna",
            HI to "रंग", AR to "اللون"
        ),
        "brightness" to mapOf(
            KO to "밝기", EN to "Brightness", JA to "明るさ", ZH to "亮度",
            ES to "Brillo", FR to "Luminosité", DE to "Helligkeit", RU to "Яркость",
            PT to "Brilho", VI to "Độ sáng", TH to "ความสว่าง", ID to "Kecerahan",
            HI to "चमक", AR to "السطوع"
        ),
        // 알람 예고 깜박임 (2026-08-10 사용자: "알람 울리기 10분전 20분전 이런식")
        "blink_before" to mapOf(
            KO to "미리 깜박여 예고", EN to "Blink before it rings",
            JA to "鳴る前に点滅で予告", ZH to "响铃前闪烁提醒",
            ES to "Parpadear antes de sonar", FR to "Clignoter avant la sonnerie",
            DE to "Vorher blinken", RU to "Мигать заранее",
            PT to "Piscar antes de tocar", VI to "Nhấp nháy báo trước",
            TH to "กะพริบเตือนล่วงหน้า", ID to "Berkedip sebelum berbunyi",
            HI to "बजने से पहले झपकाएं", AR to "وميض قبل الرنين"
        ),
        "min_before" to mapOf(
            KO to "%d분 전", EN to "%d min before", JA to "%d分前", ZH to "提前%d分钟",
            ES to "%d min antes", FR to "%d min avant", DE to "%d Min. vorher",
            RU to "за %d мин", PT to "%d min antes", VI to "trước %d phút",
            TH to "ก่อน %d นาที", ID to "%d mnt sebelumnya",
            HI to "%d मिनट पहले", AR to "قبل %d دقيقة"
        ),
        // 오늘/내일 (2026-08-10 사용자: "그리고 오늘이나 내일")
        "today" to mapOf(
            KO to "오늘", EN to "Today", JA to "今日", ZH to "今天",
            ES to "Hoy", FR to "Aujourd'hui", DE to "Heute", RU to "Сегодня",
            PT to "Hoje", VI to "Hôm nay", TH to "วันนี้", ID to "Hari ini",
            HI to "आज", AR to "اليوم"
        ),
        "tomorrow" to mapOf(
            KO to "내일", EN to "Tomorrow", JA to "明日", ZH to "明天",
            ES to "Mañana", FR to "Demain", DE to "Morgen", RU to "Завтра",
            PT to "Amanhã", VI to "Ngày mai", TH to "พรุ่งนี้", ID to "Besok",
            HI to "कल", AR to "غداً"
        ),
        "hour_before" to mapOf(
            KO to "1시간 전", EN to "1 hr before", JA to "1時間前", ZH to "提前1小时",
            ES to "1 h antes", FR to "1 h avant", DE to "1 Std. vorher",
            RU to "за 1 час", PT to "1 h antes", VI to "trước 1 giờ",
            TH to "ก่อน 1 ชั่วโมง", ID to "1 jam sebelumnya",
            HI to "1 घंटा पहले", AR to "قبل ساعة"
        ),
        "outline" to mapOf(
            KO to "글자 테두리 (배경이 밝아도 보이게)",
            EN to "Text outline (readable on any background)",
            JA to "文字の縁取り (どんな背景でも読める)",
            ZH to "文字描边 (任何背景都清晰)",
            ES to "Borde del texto (legible en cualquier fondo)",
            FR to "Contour du texte (lisible sur tout fond)",
            DE to "Textkontur (auf jedem Hintergrund lesbar)",
            RU to "Обводка текста (читается на любом фоне)",
            PT to "Contorno do texto (legível em qualquer fundo)",
            VI to "Viền chữ (đọc được trên mọi nền)",
            TH to "เส้นขอบตัวอักษร (อ่านได้ทุกพื้นหลัง)",
            ID to "Garis tepi teks (terbaca di latar apa pun)",
            HI to "अक्षर की रूपरेखा (किसी भी पृष्ठभूमि पर पढ़ने योग्य)",
            AR to "حدود النص (يُقرأ على أي خلفية)"
        ),
        "autostart_label" to mapOf(
            KO to "재부팅 후 자동으로 띄우기", EN to "Restore after reboot",
            JA to "再起動後に自動で表示", ZH to "重启后自动显示",
            ES to "Restaurar tras reiniciar", FR to "Rétablir après redémarrage",
            DE to "Nach Neustart wiederherstellen", RU to "Восстанавливать после перезагрузки",
            PT to "Restaurar após reiniciar", VI to "Bật lại sau khi khởi động",
            TH to "แสดงอีกครั้งหลังรีสตาร์ท", ID to "Tampilkan lagi setelah mulai ulang",
            HI to "रीबूट के बाद फिर दिखाएं", AR to "الاستعادة بعد إعادة التشغيل"
        ),
        "autostart_hint" to mapOf(
            KO to "폰을 껐다 켜도 메모가 그대로 남습니다",
            EN to "Your memos come back after you restart the phone",
            JA to "電源を入れ直してもメモが残ります",
            ZH to "重启手机后便签依然在",
            ES to "Tus notas vuelven al reiniciar el teléfono",
            FR to "Vos mémos reviennent après le redémarrage",
            DE to "Notizen kehren nach dem Neustart zurück",
            RU to "Заметки вернутся после перезагрузки",
            PT to "Suas notas voltam após reiniciar o telefone",
            VI to "Ghi chú trở lại sau khi khởi động lại máy",
            TH to "บันทึกจะกลับมาหลังรีสตาร์ทเครื่อง",
            ID to "Catatan kembali setelah ponsel dinyalakan ulang",
            HI to "फ़ोन दोबारा चालू करने पर मेमो वापस आ जाते हैं",
            AR to "تعود مذكراتك بعد إعادة تشغيل الهاتف"
        ),

        // ---------- 음성 메모 (녹음은 폰의 녹음 앱이 한다) ----------
        "voice" to mapOf(
            KO to "음성 메모", EN to "Voice memo", JA to "音声メモ", ZH to "语音便签",
            ES to "Nota de voz", FR to "Mémo vocal", DE to "Sprachnotiz",
            RU to "Голосовая заметка", PT to "Nota de voz", VI to "Ghi chú giọng nói",
            TH to "บันทึกเสียง", ID to "Catatan suara", HI to "वॉइस मेमो",
            AR to "مذكرة صوتية"
        ),
        // 2026-08-10 사용자: "녹음 붙이기 짧게 '녹음'으로" — 빨간 원 아이콘이 뜻을 대신한다
        "voice_add" to mapOf(
            KO to "녹음", EN to "Record", JA to "録音",
            ZH to "录音", ES to "Grabar", FR to "Enregistrer",
            DE to "Aufnehmen", RU to "Запись",
            PT to "Gravar", VI to "Ghi âm",
            TH to "บันทึกเสียง", ID to "Rekam",
            HI to "रिकॉर्ड", AR to "تسجيل"
        ),
        "voice_again" to mapOf(
            KO to "다시 녹음", EN to "Record again", JA to "録音し直す",
            ZH to "重新录音", ES to "Grabar de nuevo", FR to "Réenregistrer",
            DE to "Neu aufnehmen", RU to "Записать заново",
            PT to "Gravar de novo", VI to "Ghi lại",
            TH to "บันทึกใหม่", ID to "Rekam ulang",
            HI to "फिर रिकॉर्ड करें", AR to "إعادة التسجيل"
        ),
        "voice_play" to mapOf(
            KO to "▶ 재생", EN to "▶ Play", JA to "▶ 再生", ZH to "▶ 播放",
            ES to "▶ Reproducir", FR to "▶ Lire", DE to "▶ Abspielen",
            RU to "▶ Воспроизвести", PT to "▶ Reproduzir", VI to "▶ Phát",
            TH to "▶ เล่น", ID to "▶ Putar", HI to "▶ चलाएं", AR to "▶ تشغيل"
        ),
        "voice_delete" to mapOf(
            KO to "🗑 녹음 삭제", EN to "🗑 Remove", JA to "🗑 録音を削除",
            ZH to "🗑 删除录音", ES to "🗑 Quitar", FR to "🗑 Supprimer",
            DE to "🗑 Entfernen", RU to "🗑 Удалить", PT to "🗑 Remover",
            VI to "🗑 Xóa bản ghi", TH to "🗑 ลบเสียง", ID to "🗑 Hapus rekaman",
            HI to "🗑 हटाएं", AR to "🗑 حذف التسجيل"
        ),
        "voice_removed" to mapOf(
            KO to "녹음을 뗐습니다", EN to "Recording removed", JA to "録音を外しました",
            ZH to "已移除录音", ES to "Grabación eliminada", FR to "Enregistrement supprimé",
            DE to "Aufnahme entfernt", RU to "Запись удалена", PT to "Gravação removida",
            VI to "Đã xóa bản ghi", TH to "ลบเสียงแล้ว", ID to "Rekaman dihapus",
            HI to "रिकॉर्डिंग हटाई गई", AR to "تم حذف التسجيل"
        ),
        "voice_saved" to mapOf(
            KO to "녹음을 붙였습니다", EN to "Recording attached", JA to "録音を追加しました",
            ZH to "已添加录音", ES to "Grabación añadida", FR to "Enregistrement ajouté",
            DE to "Aufnahme hinzugefügt", RU to "Запись добавлена", PT to "Gravação adicionada",
            VI to "Đã thêm bản ghi", TH to "เพิ่มเสียงแล้ว", ID to "Rekaman ditambahkan",
            HI to "रिकॉर्डिंग जोड़ी गई", AR to "تمت إضافة التسجيل"
        ),
        "voice_failed" to mapOf(
            KO to "녹음을 가져오지 못했습니다", EN to "Couldn't get the recording",
            JA to "録音を取得できませんでした", ZH to "无法获取录音",
            ES to "No se pudo obtener la grabación", FR to "Impossible de récupérer l'enregistrement",
            DE to "Aufnahme konnte nicht geholt werden", RU to "Не удалось получить запись",
            PT to "Não foi possível obter a gravação", VI to "Không lấy được bản ghi",
            TH to "ไม่สามารถรับไฟล์เสียงได้", ID to "Tidak bisa mengambil rekaman",
            HI to "रिकॉर्डिंग नहीं मिल सकी", AR to "تعذر الحصول على التسجيل"
        ),
        "voice_no_app" to mapOf(
            KO to "이 폰에서 쓸 수 있는 녹음 앱을 찾지 못했습니다",
            EN to "No recorder app found on this phone",
            JA to "この端末で使える録音アプリが見つかりません",
            ZH to "未找到可用的录音应用",
            ES to "No se encontró una app de grabación en este teléfono",
            FR to "Aucune application d'enregistrement trouvée sur ce téléphone",
            DE to "Keine Aufnahme-App auf diesem Telefon gefunden",
            RU to "На этом телефоне не найдено приложение для записи",
            PT to "Nenhum app de gravação encontrado neste telefone",
            VI to "Không tìm thấy ứng dụng ghi âm trên máy này",
            TH to "ไม่พบแอปบันทึกเสียงในเครื่องนี้",
            ID to "Tidak menemukan aplikasi perekam di ponsel ini",
            HI to "इस फ़ोन में कोई रिकॉर्डर ऐप नहीं मिला",
            AR to "لم يتم العثور على تطبيق تسجيل على هذا الهاتف"
        ),

        "overlay_channel" to mapOf(
            KO to "오버레이 실행 중", EN to "Overlay running", JA to "オーバーレイ実行中",
            ZH to "悬浮便签运行中", ES to "Superposición activa", FR to "Superposition active",
            DE to "Overlay aktiv", RU to "Оверлей активен", PT to "Sobreposição ativa",
            VI to "Lớp phủ đang chạy", TH to "โอเวอร์เลย์กำลังทำงาน",
            ID to "Overlay berjalan", HI to "ओवरले चल रहा है", AR to "التراكب قيد التشغيل"
        ),
        "overlay_running" to mapOf(
            KO to "화면에 메모를 띄우고 있습니다", EN to "Showing memos on your screen",
            JA to "画面にメモを表示しています", ZH to "正在屏幕上显示便签",
            ES to "Mostrando notas en pantalla", FR to "Mémos affichés à l'écran",
            DE to "Notizen werden angezeigt", RU to "Заметки показаны на экране",
            PT to "Mostrando notas na tela", VI to "Đang hiển thị ghi chú trên màn hình",
            TH to "กำลังแสดงบันทึกบนหน้าจอ", ID to "Menampilkan catatan di layar",
            HI to "स्क्रीन पर मेमो दिख रहे हैं", AR to "عرض المذكرات على الشاشة"
        ),

        // ---- 📖 설명서 (2026-08-11 사용자: "이미지 포함 쉽고 간단한 설명서 버튼") ----
        "guide_label" to mapOf(
            KO to "설명서", EN to "User guide", JA to "使い方", ZH to "使用说明",
            ES to "Guía de uso", FR to "Guide d'utilisation", DE to "Anleitung",
            RU to "Инструкция", PT to "Guia de uso", VI to "Hướng dẫn",
            TH to "คู่มือการใช้", ID to "Panduan", HI to "गाइड", AR to "الدليل"
        ),
        "guide_hint" to mapOf(
            KO to "그림으로 보는 쉬운 사용법", EN to "Easy how-to with pictures",
            JA to "図解でかんたん説明", ZH to "图解简单教程",
            ES to "Cómo usar, con imágenes", FR to "Mode d'emploi illustré",
            DE to "Einfache Anleitung mit Bildern", RU to "Простая инструкция с картинками",
            PT to "Como usar, com imagens", VI to "Cách dùng kèm hình ảnh",
            TH to "วิธีใช้พร้อมรูปภาพ", ID to "Cara pakai dengan gambar",
            HI to "चित्रों के साथ आसान गाइड", AR to "شرح سهل بالصور"
        ),
        "guide_modes_t" to mapOf(
            KO to "빨강 = 편집 · 초록 = 통과", EN to "Red = Edit · Green = Pass",
            JA to "赤 = 編集 · 緑 = 通過", ZH to "红 = 编辑 · 绿 = 穿透",
            ES to "Rojo = Editar · Verde = Paso", FR to "Rouge = Édition · Vert = Passage",
            DE to "Rot = Bearbeiten · Grün = Durchlass", RU to "Красный = правка · Зелёный = пропуск",
            PT to "Vermelho = Editar · Verde = Passagem", VI to "Đỏ = Sửa · Xanh = Xuyên",
            TH to "แดง = แก้ไข · เขียว = ทะลุ", ID to "Merah = Edit · Hijau = Tembus",
            HI to "लाल = एडिट · हरा = पास", AR to "أحمر = تحرير · أخضر = مرور"
        ),
        "guide_modes_b" to mapOf(
            KO to "화면 구석의 원을 누를 때마다 바뀝니다. 초록일 때는 메모가 떠 있어도 다른 앱을 그대로 쓸 수 있어요.",
            EN to "Tap the corner circle to switch. When green, you can use other apps right through the memos.",
            JA to "隅の円を押すたびに切り替わります。緑のときはメモが表示されたまま他のアプリを使えます。",
            ZH to "每次点角落的圆圈就会切换。绿色时便签仍显示，但可正常使用其他应用。",
            ES to "Toca el círculo de la esquina para cambiar. En verde puedes usar otras apps a través de las notas.",
            FR to "Touchez le cercle du coin pour changer. En vert, utilisez les autres apps à travers les mémos.",
            DE to "Kreis in der Ecke antippen zum Wechseln. Bei Grün lassen sich andere Apps durch die Notizen hindurch bedienen.",
            RU to "Нажимайте круг в углу для переключения. В зелёном режиме приложениями можно пользоваться сквозь заметки.",
            PT to "Toque no círculo do canto para alternar. No verde, use outros apps através das notas.",
            VI to "Chạm vòng tròn ở góc để đổi chế độ. Khi xanh, bạn dùng ứng dụng khác xuyên qua ghi chú.",
            TH to "แตะวงกลมที่มุมเพื่อสลับโหมด ตอนสีเขียวใช้แอปอื่นได้ตามปกติแม้บันทึกยังแสดงอยู่",
            ID to "Ketuk lingkaran sudut untuk berganti mode. Saat hijau, aplikasi lain tetap bisa dipakai menembus catatan.",
            HI to "कोने का गोला दबाकर मोड बदलें। हरे में मेमो के आर-पार दूसरे ऐप चला सकते हैं।",
            AR to "اضغط دائرة الزاوية للتبديل. عندما تكون خضراء يمكنك استخدام التطبيقات عبر المذكرات."
        ),
        "guide_add_t" to mapOf(
            KO to "메모 만들기", EN to "Add a memo", JA to "メモを作る", ZH to "创建便签",
            ES to "Crear una nota", FR to "Créer un mémo", DE to "Notiz erstellen",
            RU to "Создать заметку", PT to "Criar uma nota", VI to "Tạo ghi chú",
            TH to "สร้างบันทึก", ID to "Buat catatan", HI to "मेमो बनाएं", AR to "إنشاء مذكرة"
        ),
        "guide_add_b" to mapOf(
            KO to "빨간 원을 누른 뒤, 아래의 ➕ 단추를 누르면 새 메모가 생깁니다.",
            EN to "Tap the red circle, then tap the ➕ button at the bottom to add a new memo.",
            JA to "赤い円を押してから、下の ➕ ボタンで新しいメモを追加します。",
            ZH to "点红色圆圈后，按下方的 ➕ 按钮即可新建便签。",
            ES to "Toca el círculo rojo y luego el botón ➕ de abajo para crear una nota.",
            FR to "Touchez le cercle rouge, puis le bouton ➕ en bas pour créer un mémo.",
            DE to "Roten Kreis antippen, dann unten auf ➕ tippen — fertig ist die neue Notiz.",
            RU to "Нажмите красный круг, затем кнопку ➕ внизу — появится новая заметка.",
            PT to "Toque no círculo vermelho e depois no botão ➕ embaixo para criar uma nota.",
            VI to "Chạm vòng đỏ, rồi chạm nút ➕ bên dưới để tạo ghi chú mới.",
            TH to "แตะวงกลมแดง แล้วกดปุ่ม ➕ ด้านล่างเพื่อสร้างบันทึกใหม่",
            ID to "Ketuk lingkaran merah, lalu tombol ➕ di bawah untuk membuat catatan baru.",
            HI to "लाल गोला दबाएं, फिर नीचे ➕ बटन से नया मेमो बनाएं।",
            AR to "اضغط الدائرة الحمراء ثم زر ➕ في الأسفل لإنشاء مذكرة جديدة."
        ),
        "guide_move_t" to mapOf(
            KO to "옮기기 · 고치기", EN to "Move · Edit", JA to "移動・編集", ZH to "移动·编辑",
            ES to "Mover · Editar", FR to "Déplacer · Modifier", DE to "Verschieben · Ändern",
            RU to "Двигать · Менять", PT to "Mover · Editar", VI to "Di chuyển · Sửa",
            TH to "ย้าย · แก้ไข", ID to "Pindah · Ubah", HI to "हिलाएं · बदलें", AR to "نقل · تعديل"
        ),
        "guide_move_b" to mapOf(
            KO to "빨강일 때 메모를 끌면 옮겨지고, 짧게 누르면 편집창이 열립니다.",
            EN to "In red mode, drag a memo to move it, or tap it to open the editor.",
            JA to "赤のとき、メモをドラッグで移動、短くタップで編集画面が開きます。",
            ZH to "红色模式下拖动便签可移动，轻点则打开编辑窗口。",
            ES to "En modo rojo, arrastra la nota para moverla o tócala para editarla.",
            FR to "En mode rouge, faites glisser le mémo pour le déplacer, ou touchez-le pour l'éditer.",
            DE to "Im roten Modus: Notiz ziehen zum Verschieben, antippen zum Bearbeiten.",
            RU to "В красном режиме перетащите заметку, чтобы переместить, или коснитесь для правки.",
            PT to "No modo vermelho, arraste a nota para mover ou toque para editar.",
            VI to "Ở chế độ đỏ, kéo ghi chú để di chuyển, chạm nhẹ để mở cửa sổ sửa.",
            TH to "ในโหมดแดง ลากบันทึกเพื่อย้าย หรือแตะเพื่อเปิดหน้าแก้ไข",
            ID to "Dalam mode merah, seret catatan untuk memindah, ketuk untuk mengedit.",
            HI to "लाल मोड में मेमो खींचकर हिलाएं, या टैप कर एडिट खोलें।",
            AR to "في الوضع الأحمر اسحب المذكرة لنقلها أو المسها لفتح التحرير."
        ),
        "guide_delete_t" to mapOf(
            KO to "지우기", EN to "Delete", JA to "削除", ZH to "删除",
            ES to "Eliminar", FR to "Supprimer", DE to "Löschen", RU to "Удалить",
            PT to "Excluir", VI to "Xóa", TH to "ลบ", ID to "Hapus",
            HI to "हटाएं", AR to "حذف"
        ),
        "guide_delete_b" to mapOf(
            KO to "빨강일 때 메모를 짧게 누르고, 편집창의 '삭제' 단추를 누르세요.",
            EN to "In red mode, tap the memo, then press 'Delete' in the editor.",
            JA to "赤のときメモをタップし、編集画面の「削除」を押します。",
            ZH to "红色模式下点便签，再按编辑窗口中的\"删除\"。",
            ES to "En modo rojo, toca la nota y pulsa 'Eliminar' en el editor.",
            FR to "En mode rouge, touchez le mémo puis 'Supprimer' dans l'éditeur.",
            DE to "Im roten Modus Notiz antippen, dann im Editor 'Löschen' drücken.",
            RU to "В красном режиме коснитесь заметки и нажмите «Удалить» в редакторе.",
            PT to "No modo vermelho, toque na nota e pressione 'Excluir' no editor.",
            VI to "Ở chế độ đỏ, chạm ghi chú rồi nhấn 'Xóa' trong cửa sổ sửa.",
            TH to "ในโหมดแดง แตะบันทึกแล้วกด 'ลบ' ในหน้าแก้ไข",
            ID to "Dalam mode merah, ketuk catatan lalu tekan 'Hapus' di editor.",
            HI to "लाल मोड में मेमो टैप करें, फिर एडिटर में 'हटाएं' दबाएं।",
            AR to "في الوضع الأحمر المس المذكرة ثم اضغط «حذف» في نافذة التحرير."
        ),
        "guide_alarm_t" to mapOf(
            KO to "알람 · 확인 받기", EN to "Alarm · Check-off", JA to "アラーム・確認",
            ZH to "闹钟·确认", ES to "Alarma · Confirmación", FR to "Alarme · Confirmation",
            DE to "Alarm · Bestätigung", RU to "Будильник · Отметка", PT to "Alarme · Confirmação",
            VI to "Báo thức · Xác nhận", TH to "ปลุก · ยืนยัน", ID to "Alarm · Konfirmasi",
            HI to "अलार्म · पुष्टि", AR to "منبّه · تأكيد"
        ),
        "guide_alarm_b" to mapOf(
            KO to "편집창에서 시간을 걸면 그 시각에 뜨거나 소리가 납니다. '확인 받기'를 켜면 직접 누를 때까지 깜박여요.",
            EN to "Set a time in the editor to show the memo or ring at that time. Turn on 'Check-off' and it blinks until you tap it.",
            JA to "編集画面で時刻を設定すると、その時刻に表示や音が出ます。「確認」をオンにするとタップするまで点滅します。",
            ZH to "在编辑窗口设置时间，便签会在该时刻显示或响铃。开启\"确认\"后会一直闪烁直到你点它。",
            ES to "Fija una hora en el editor para mostrar la nota o sonar. Con 'Confirmación' parpadea hasta que la toques.",
            FR to "Réglez une heure dans l'éditeur : le mémo s'affiche ou sonne à l'heure dite. Avec 'Confirmation', il clignote jusqu'à ce que vous le touchiez.",
            DE to "Im Editor eine Uhrzeit setzen — die Notiz erscheint oder klingelt dann. Mit 'Bestätigung' blinkt sie, bis du sie antippst.",
            RU to "Задайте время в редакторе — заметка появится или прозвенит. С «Отметкой» она мигает, пока вы её не коснётесь.",
            PT to "Defina uma hora no editor para mostrar a nota ou tocar. Com 'Confirmação', ela pisca até você tocar.",
            VI to "Đặt giờ trong cửa sổ sửa để ghi chú hiện hoặc kêu đúng giờ. Bật 'Xác nhận' thì nó nhấp nháy đến khi bạn chạm.",
            TH to "ตั้งเวลาในหน้าแก้ไข บันทึกจะแสดงหรือส่งเสียงตามเวลา เปิด 'ยืนยัน' แล้วจะกะพริบจนกว่าจะแตะ",
            ID to "Atur waktu di editor agar catatan muncul atau berbunyi. Nyalakan 'Konfirmasi' maka ia berkedip sampai diketuk.",
            HI to "एडिटर में समय सेट करें — उस समय मेमो दिखेगा या बजेगा। 'पुष्टि' चालू करें तो टैप करने तक झपकेगा।",
            AR to "حدّد وقتاً في نافذة التحرير لتظهر المذكرة أو ترنّ. مع «التأكيد» تومض حتى تلمسها."
        ),
        "guide_exit_t" to mapOf(
            KO to "끝내기", EN to "Exit", JA to "終了", ZH to "退出",
            ES to "Salir", FR to "Quitter", DE to "Beenden", RU to "Выход",
            PT to "Sair", VI to "Thoát", TH to "ออก", ID to "Keluar",
            HI to "बंद करें", AR to "إنهاء"
        ),
        "guide_exit_b" to mapOf(
            KO to "구석의 원을 길게 누르거나, 알림창의 '메모 끄기'를 누르면 메모가 꺼집니다.",
            EN to "Long-press the corner circle, or tap 'Stop' in the notification.",
            JA to "隅の円を長押しするか、通知の「メモを消す」を押します。",
            ZH to "长按角落圆圈，或在通知栏点\"关闭便签\"。",
            ES to "Mantén pulsado el círculo o toca 'Apagar' en la notificación.",
            FR to "Appui long sur le cercle, ou 'Arrêter' dans la notification.",
            DE to "Kreis lange drücken oder in der Benachrichtigung 'Aus' tippen.",
            RU to "Долгое нажатие на круг или «Выключить» в уведомлении.",
            PT to "Pressione e segure o círculo, ou toque 'Desligar' na notificação.",
            VI to "Nhấn giữ vòng tròn ở góc, hoặc chạm 'Tắt' trong thông báo.",
            TH to "กดวงกลมมุมค้างไว้ หรือแตะ 'ปิด' ในแถบแจ้งเตือน",
            ID to "Tekan lama lingkaran sudut, atau ketuk 'Matikan' di notifikasi.",
            HI to "कोने का गोला देर तक दबाएं, या नोटिफिकेशन में 'बंद करें' टैप करें।",
            AR to "اضغط مطولاً على الدائرة أو المس «إيقاف» في الإشعار."
        ),
        "guide_fix_t" to mapOf(
            KO to "메모가 이상해 보이면", EN to "If a memo looks broken",
            JA to "メモがおかしいとき", ZH to "便签显示异常时",
            ES to "Si una nota se ve mal", FR to "Si un mémo s'affiche mal",
            DE to "Wenn eine Notiz kaputt aussieht", RU to "Если заметка выглядит странно",
            PT to "Se uma nota parecer quebrada", VI to "Nếu ghi chú hiển thị lạ",
            TH to "ถ้าบันทึกแสดงผิดปกติ", ID to "Jika catatan tampak aneh",
            HI to "अगर मेमो अजीब दिखे", AR to "إذا بدت المذكرة غريبة"
        ),
        "guide_fix_b" to mapOf(
            KO to "글자가 세로로 한 자씩 보이면 화면 끝에 몰린 것입니다. 빨강일 때 그 메모를 살짝 끌었다 놓으세요 — 자리가 바로 고쳐집니다. 필요 없으면 짧게 눌러 '삭제'하세요.",
            EN to "If letters stack vertically, the memo is stuck at the screen edge. In red mode, drag it slightly and release — its position is fixed instantly. Or tap it and press 'Delete'.",
            JA to "文字が縦に並ぶのは画面の端に寄りすぎたためです。赤のときに少しドラッグして放すと直ります。不要ならタップして「削除」を。",
            ZH to "文字竖着排列说明便签挤在屏幕边缘。红色模式下稍微拖动一下再松手即可修复。不需要就点它按\"删除\"。",
            ES to "Si las letras salen en vertical, la nota quedó pegada al borde. En modo rojo, arrástrala un poco y suéltala — se arregla al instante. O tócala y pulsa 'Eliminar'.",
            FR to "Si les lettres s'empilent verticalement, le mémo est collé au bord. En mode rouge, déplacez-le légèrement et relâchez — c'est réparé. Ou touchez-le et 'Supprimer'.",
            DE to "Stehen die Buchstaben senkrecht, klebt die Notiz am Rand. Im roten Modus kurz ziehen und loslassen — behoben. Oder antippen und 'Löschen'.",
            RU to "Если буквы идут столбиком, заметка прижата к краю. В красном режиме чуть перетащите её и отпустите — положение исправится. Или коснитесь и «Удалить».",
            PT to "Se as letras ficarem na vertical, a nota está presa na borda. No modo vermelho, arraste-a um pouco e solte — pronto. Ou toque e 'Excluir'.",
            VI to "Nếu chữ xếp dọc từng ký tự, ghi chú bị kẹt ở mép màn hình. Ở chế độ đỏ, kéo nhẹ rồi thả — vị trí được sửa ngay. Hoặc chạm và nhấn 'Xóa'.",
            TH to "ถ้าตัวอักษรเรียงแนวตั้ง แสดงว่าบันทึกติดขอบจอ ในโหมดแดงลากเบา ๆ แล้วปล่อย จะกลับเป็นปกติ หรือแตะแล้วกด 'ลบ'",
            ID to "Jika huruf tersusun vertikal, catatan terjepit di tepi layar. Dalam mode merah, seret sedikit lalu lepas — posisinya langsung benar. Atau ketuk dan 'Hapus'.",
            HI to "अगर अक्षर खड़ी कतार में दिखें तो मेमो किनारे पर फंसा है। लाल मोड में हल्का खींचकर छोड़ें — ठीक हो जाएगा। या टैप कर 'हटाएं'।",
            AR to "إذا ظهرت الحروف عمودياً فالمذكرة عالقة عند الحافة. في الوضع الأحمر اسحبها قليلاً واتركها — تُصلح فوراً. أو المسها واضغط «حذف»."
        ),

        // ⚙️ 설정 앱에서는 메모가 안 보인다 — 안드로이드가 일부러 가리는 것이라
        //    우리가 못 고친다. 못 고치는 것은 미리 알려 주는 것이 유일한 답이다.
        "guide_settings_t" to mapOf(
            KO to "설정 앱에서는 안 보여요",
            EN to "Not shown over Settings",
            JA to "設定アプリの上では見えません",
            ZH to "在系统设置上方不显示",
            ES to "No aparece sobre Ajustes",
            FR to "Invisible au-dessus des Réglages",
            DE to "Über den Einstellungen nicht sichtbar",
            RU to "Не видно поверх Настроек",
            PT to "Não aparece sobre as Definições",
            VI to "Không hiện trên ứng dụng Cài đặt",
            TH to "ไม่แสดงบนแอปการตั้งค่า",
            ID to "Tidak tampil di atas Setelan",
            HI to "सेटिंग्स ऐप के ऊपर नहीं दिखता",
            AR to "لا يظهر فوق تطبيق الإعدادات"
        ),
        "guide_settings_b" to mapOf(
            KO to "안드로이드가 설정처럼 민감한 화면에서는 다른 앱의 창을 가리도록 " +
                "정해 두었습니다. 고장이 아니고, 앱에서 고칠 수 있는 것도 아닙니다. " +
                "설정에서 나오면 메모가 그대로 다시 보입니다.",
            EN to "Android hides windows from other apps on sensitive screens like " +
                "Settings. Nothing is broken, and no app can change this. " +
                "Your memos come back as soon as you leave Settings.",
            JA to "Androidは設定のような重要な画面では他アプリの窓を隠す決まりです。" +
                "故障ではなく、アプリ側では直せません。設定から出れば元どおり見えます。",
            ZH to "在设置等敏感界面，Android 会隐藏其他应用的浮窗。这不是故障，应用也无法" +
                "更改。离开设置后便签就会恢复显示。",
            ES to "Android oculta las ventanas de otras apps en pantallas sensibles " +
                "como Ajustes. No es un fallo y ninguna app puede cambiarlo. " +
                "Tus notas vuelven al salir de Ajustes.",
            FR to "Android masque les fenêtres des autres applis sur les écrans " +
                "sensibles comme les Réglages. Ce n'est pas un bug et aucune appli " +
                "ne peut le changer. Vos notes reviennent en quittant les Réglages.",
            DE to "Android blendet Fenster anderer Apps auf sensiblen Bildschirmen " +
                "wie den Einstellungen aus. Das ist kein Fehler und keine App kann " +
                "das ändern. Ihre Notizen erscheinen wieder, sobald Sie sie verlassen.",
            RU to "На важных экранах вроде Настроек Android скрывает окна других " +
                "приложений. Это не сбой, и приложение не может это изменить. " +
                "Заметки вернутся, как только вы выйдете из Настроек.",
            PT to "O Android oculta janelas de outras apps em ecrãs sensíveis como " +
                "as Definições. Não é uma falha e nenhuma app pode mudar isso. " +
                "As notas voltam assim que sair das Definições.",
            VI to "Android ẩn cửa sổ của ứng dụng khác trên các màn hình nhạy cảm " +
                "như Cài đặt. Đây không phải lỗi và ứng dụng không thể thay đổi. " +
                "Ghi chú sẽ hiện lại ngay khi bạn rời Cài đặt.",
            TH to "Android จะซ่อนหน้าต่างของแอปอื่นบนหน้าจอสำคัญอย่างการตั้งค่า " +
                "ไม่ใช่ความผิดพลาด และแอปแก้ไม่ได้ โน้ตจะกลับมาเมื่อออกจากการตั้งค่า",
            ID to "Android menyembunyikan jendela aplikasi lain di layar sensitif " +
                "seperti Setelan. Ini bukan kerusakan dan tak bisa diubah aplikasi. " +
                "Memo muncul lagi begitu Anda keluar dari Setelan.",
            HI to "सेटिंग्स जैसी संवेदनशील स्क्रीन पर Android दूसरे ऐप की विंडो छिपा देता है। " +
                "यह ख़राबी नहीं है और कोई ऐप इसे बदल नहीं सकता। " +
                "सेटिंग्स से बाहर आते ही मेमो फिर दिख जाएँगे।",
            AR to "يُخفي أندرويد نوافذ التطبيقات الأخرى في الشاشات الحساسة مثل الإعدادات. " +
                "هذا ليس عطلًا ولا يمكن لأي تطبيق تغييره. " +
                "تعود مذكراتك بمجرد خروجك من الإعدادات."
        ),
        // ---- 🔔 알림음 (2026-08-11 사용자: "무료. 소리는 선택할 수 있게") ----
        "sound_pick" to mapOf(
            KO to "알림음 고르기", EN to "Choose alarm sound", JA to "通知音を選ぶ",
            ZH to "选择提示音", ES to "Elegir sonido", FR to "Choisir la sonnerie",
            DE to "Ton wählen", RU to "Выбрать звук", PT to "Escolher som",
            VI to "Chọn âm báo", TH to "เลือกเสียงแจ้งเตือน", ID to "Pilih nada",
            HI to "अलार्म ध्वनि चुनें", AR to "اختيار النغمة"
        ),
        "sound_default" to mapOf(
            KO to "기본 알림음", EN to "Default sound", JA to "既定の通知音",
            ZH to "默认提示音", ES to "Sonido predeterminado", FR to "Sonnerie par défaut",
            DE to "Standardton", RU to "Звук по умолчанию", PT to "Som padrão",
            VI to "Âm mặc định", TH to "เสียงเริ่มต้น", ID to "Nada bawaan",
            HI to "डिफ़ॉल्ट ध्वनि", AR to "النغمة الافتراضية"
        ),
        // 📳 청각 장애용 센 진동 (2026-08-11 사용자: "진동모드 청각 장애용")
        // '그 시각에 나타나기' 알람에 소리를 얹는 선택 (2026-08-13 사용자 요청)
        "show_sound" to mapOf(
            KO to "소리도 울리기", EN to "Also ring", JA to "音も鳴らす", ZH to "同时响铃",
            ES to "También sonar", FR to "Sonner aussi", DE to "Auch klingeln", RU to "И со звуком",
            PT to "Também tocar", VI to "Kèm chuông", TH to "มีเสียงด้วย", ID to "Juga berbunyi",
            HI to "आवाज़ भी", AR to "مع صوت"
        ),
        // 녹음 표시는 그림 대신 글자로 (2026-08-13 사용자: "그림 빼자, 텍스트로 전달")
        "voice_mark" to mapOf(
            KO to "[녹음]", EN to "[Voice]", JA to "[録音]", ZH to "[录音]",
            ES to "[Audio]", FR to "[Audio]", DE to "[Audio]", RU to "[Запись]",
            PT to "[Áudio]", VI to "[Ghi âm]", TH to "[เสียง]", ID to "[Audio]",
            HI to "[ऑडियो]", AR to "[تسجيل]"
        ),
        "vibrate" to mapOf(
            KO to "진동", EN to "Vibrate", JA to "振動", ZH to "振动",
            ES to "Vibración", FR to "Vibration", DE to "Vibration", RU to "Вибрация",
            PT to "Vibração", VI to "Rung", TH to "สั่น", ID to "Getar",
            HI to "कंपन", AR to "اهتزاز"
        )
    )

    private const val PREF = "settings"
    private const val KEY = "lang"

    /** 이 값이 저장돼 있으면 "폰 설정을 따른다"는 뜻. 기본값이기도 하다. */
    const val AUTO = "auto"

    /** 언어 고르는 칸에 보여 줄 목록. **맨 앞이 '자동'이다.** */
    val pickerCodes = listOf(AUTO) + codes

    fun pickerNames(ctx: Context): List<String> = listOf(autoName(ctx)) + names

    /** 사용자가 직접 고른 값. 안 골랐으면 [AUTO]. */
    fun saved(ctx: Context): String =
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString(KEY, AUTO) ?: AUTO

    /** 실제로 화면에 쓸 언어. */
    fun get(ctx: Context): String {
        val picked = saved(ctx)
        if (picked != AUTO && picked in codes) return picked
        return systemLang(ctx)
    }

    /**
     * 폰에 설정된 언어.
     *
     * ⚠️ **모르는 언어일 때 한국어로 떨어뜨리면 안 된다.**
     * 예전에는 저장된 값이 없으면 무조건 한국어였다 —
     * **외국인이 깔면 첫 화면부터 한국어**가 떴다 (2026-08-08 사용자 지적).
     * 우리가 가진 14개에 없으면 **영어**로 간다.
     */
    private fun systemLang(ctx: Context): String {
        val raw = runCatching {
            ctx.resources.configuration.locales[0].language.lowercase()
        }.getOrNull().orEmpty()
        // ⚠️ 자바는 인도네시아어를 옛 코드 'in' 으로 준다. 'id' 로 바꿔 줘야 걸린다.
        val code = if (raw == "in") ID else raw
        return if (code in codes) code else EN
    }

    /** '자동'이 지금 어느 말로 풀리는지 같이 보여 준다 — "자동 · 한국어" */
    private fun autoName(ctx: Context): String {
        val sys = systemLang(ctx)
        val native = codes.indexOf(sys).let { if (it >= 0) names[it] else "English" }
        return "${s(ctx, "lang_auto")} · $native"
    }

    fun set(ctx: Context, lang: String) {
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit().putString(KEY, lang).apply()
    }

    // 뜻을 못 찾으면 영어로 대신한다. 여기서도 한국어로 떨어뜨리면 안 된다.
    fun s(ctx: Context, key: String): String =
        strings[key]?.get(get(ctx)) ?: strings[key]?.get(EN) ?: key
}
