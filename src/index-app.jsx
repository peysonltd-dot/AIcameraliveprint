
        const { useState, useEffect, useRef } = React;
        const API_BASE_URL = window.PEYSON_API_BASE;

        function WaitingPortrait({lang, progress}) {
            const host = useRef(null);
            const ui = useRef(null);
            const display = useRef(null);
            if (!display.current) display.current = TourismProgress.createDisplayProgress();
            useEffect(() => {
                ui.current = TourismProgress.mount(host.current, lang, display.current);
                return () => ui.current.dispose();
            }, [lang]);
            useEffect(() => { ui.current.update(progress); }, [progress, lang]);
            return <div ref={host} className="w-full" />;
        }

        // 多語系字典 (Traditional Chinese, English, Japanese)
        const TRANSLATIONS = {
            zh: {
                title: "AI 專屬角色",
                giftTitle: "專屬禮品兌換",
                avatarLabel: "AI 專屬角色",
                bagLabel: "現場印製提袋",
                startBtn: "開始體驗",
                startSub: "點擊下方按鈕開始體驗",
                homeBtn: "返回首頁",
                takePhotoBtn: "拍攝照片",
                cancelBtn: "取消返回首頁",
                cancelSub: "返回首頁",
                pickStyleTitle: "✨ 選擇您喜歡的角色造型 ✨",
                styleA: "【 風格 A 款 】",
                styleB: "【 風格 B 款 】",
                discardBtn: "放棄",
                confirmBtn: "確定",
                processing: "處理中...",
                submittedTitle: "選擇已送出",
                submittedSub: "選擇已送出",
                queueLabel: "您的專屬號碼",
                scanLabel: "掃碼下載角色圖片",
                scanGuide: "請用手機相機掃描 QR Code",
                autoReturn: "秒後自動返回",
                loadingTexts: [
                    "啟動視覺網路模組",
                    "正在萃取臉部幾何特徵",
                    "演算極簡線條結構",
                    "套用 AI 大賞專屬模型",
                    "即將生成雙重對照風格"
                ],
                loadingSubTexts: [
                    "系統載入中...",
                    "特徵萃取中...",
                    "線條演算中...",
                    "模型套用中...",
                    "風格生成中..."
                ]
            },
            jp: {
                title: "あなたのAIキャラクター",
                giftTitle: "あなただけのオリジナルグッズ",
                avatarLabel: "あなたのキャラクター",
                bagLabel: "その場でバッグにプリント",
                startBtn: "はじめる",
                startSub: "タップしてスタート",
                homeBtn: "ホームへ",
                takePhotoBtn: "撮影する",
                cancelBtn: "キャンセル",
                cancelSub: "ホームへ戻る",
                pickStyleTitle: "✨ お好きなキャラクターを選んでください ✨",
                styleA: "【 スタイル A 】",
                styleB: "【 スタイル B 】",
                discardBtn: "キャンセル",
                confirmBtn: "このキャラクターにする",
                processing: "お待ちください…",
                submittedTitle: "受付が完了しました！",
                submittedSub: "選択が完了しました",
                queueLabel: "受付番号",
                scanLabel: "QRコードから画像を保存",
                scanGuide: "スマホのカメラでQRコードを読み取ってください",
                autoReturn: "秒後にホームに戻ります",
                loadingTexts: [
                    "準備しています…",
                    "写真を確認しています…",
                    "キャラクターを作っています…",
                    "細かい部分を仕上げています…",
                    "2種類のキャラクターを作っています…"
                ],
                loadingSubTexts: [
                    "お待ちください…",
                    "写真を確認しています…",
                    "キャラクターを作っています…",
                    "色をつけています…",
                    "仕上げています…"
                ]
            },
            en: {
                title: "Your AI Character",
                giftTitle: "Your Special Gift",
                avatarLabel: "Your AI Character",
                bagLabel: "Your Printed Bag",
                startBtn: "Get Started",
                startSub: "Tap to start",
                homeBtn: "Home",
                takePhotoBtn: "Take a Photo",
                cancelBtn: "Cancel",
                cancelSub: "Back to Home",
                pickStyleTitle: "✨ Choose Your Favorite Look ✨",
                styleA: "【 Style A 】",
                styleB: "【 Style B 】",
                discardBtn: "Cancel",
                confirmBtn: "Choose This Look",
                processing: "Please wait…",
                submittedTitle: "All Done!",
                submittedSub: "Picture selected",
                queueLabel: "YOUR NUMBER",
                scanLabel: "Scan to Save Your Picture",
                scanGuide: "Open your phone camera and scan the QR code.",
                autoReturn: "seconds until the home screen",
                loadingTexts: [
                    "Getting ready…",
                    "Checking your photo…",
                    "Creating your character…",
                    "Adding the details…",
                    "Making two styles…"
                ],
                loadingSubTexts: [
                    "Please wait…",
                    "Working on your picture…",
                    "Checking your photo…",
                    "Creating your character…",
                    "Adding the final touches…"
                ]
            }
        };

        const App = () => {
            const [step, setStep] = useState('home');
            const [lang, setLang] = useState('zh'); // 🌟 預設語言改為繁體中文 'zh'
            const [taskId, setTaskId] = useState(null);
            const [taskToken, setTaskToken] = useState(null);
            const [imgA, setImgA] = useState(null);
            const [imgB, setImgB] = useState(null);
            const [selectedChoice, setSelectedChoice] = useState(null);
            const [cameraError, setCameraError] = useState(false);

            const t = TRANSLATIONS[lang];

            const videoRef = useRef(null);
            const canvasRef = useRef(null);
            const qrCanvasRef = useRef(null);
            const [countdown, setCountdown] = useState(0);
            const [progress, setProgress] = useState({phase:'uploading', percent:0});
            const monitorRef = useRef(null);
            const requestRef = useRef(null);
            const captureTimerRef = useRef(null);
            const cameraAttemptRef = useRef(0);
            const [isSubmitting, setIsSubmitting] = useState(false);
            const [ticketNeedsCheck, setTicketNeedsCheck] = useState(false);
            const submitLock = useRef(false);
            const [stream, setStream] = useState(null);
            const [returnCountdown, setReturnCountdown] = useState(20);

            const startCamera = async () => {
                const attempt = ++cameraAttemptRef.current;
                try {
                    setCameraError(false);
                    const mediaStream = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }
                    });
                    if (attempt !== cameraAttemptRef.current) { mediaStream.getTracks().forEach(track => track.stop()); return; }
                    setStream(mediaStream);
                    setStep('camera');
                } catch (err) {
                    if (attempt === cameraAttemptRef.current) setCameraError(true);
                }
            };

            useEffect(() => {
                if (step === 'camera' && stream && videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play().catch(e => console.log("Play error:", e));
                }
            }, [step, stream]);

            const takePhoto = () => {
                if (countdown > 0 || captureTimerRef.current) return;
                setCountdown(3);
                let count = 3;
                captureTimerRef.current = setInterval(() => {
                    count -= 1;
                    setCountdown(count);
                    if (count === 0) {
                        clearInterval(captureTimerRef.current);
                        captureTimerRef.current = null;
                        capture();
                    }
                }, 1000);
            };

            const capture = async () => {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                if (!video || !canvas) return;
                const ctx = canvas.getContext('2d');
                const size = Math.min(video.videoWidth, video.videoHeight);

                canvas.width = size; canvas.height = size;
                ctx.translate(size, 0); ctx.scale(-1, 1);
                ctx.drawImage(video, (video.videoWidth - size) / 2, (video.videoHeight - size) / 2, size, size, 0, 0, size, size);

                const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                if (stream) stream.getTracks().forEach(t => t.stop());
                setStream(null);
                setStep('loading');
                setTaskId(null); setTaskToken(null);
                setProgress({phase:'uploading', percent:0});
                setSelectedChoice(null);
                const request = new AbortController();
                requestRef.current = request;
                const timeout = setTimeout(() => request.abort(), 60000);
                try {
                    const res = await fetch(API_BASE_URL + "/api/upload", {
                        method: 'POST', signal:request.signal,
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ image: dataUrl })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success || !data.taskId) throw new Error('Upload not confirmed');
                    if (requestRef.current !== request) return;
                    setTaskToken(data.taskToken);
                    setTaskId(data.taskId);
                    setProgress({phase:'pending', percent:25});
                } catch (err) {
                    if (requestRef.current === request) setProgress({phase:'failed', percent:0});
                } finally {
                    clearTimeout(timeout);
                    if (requestRef.current === request) requestRef.current = null;
                }
            };

            const finalizeChoice = async () => {
                if (!selectedChoice || submitLock.current) return;
                submitLock.current = true;
                setTicketNeedsCheck(false);
                setIsSubmitting(true);

                try {
                    const response = await fetch(API_BASE_URL + "/api/choice/" + taskId, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-Task-Token': taskToken },
                        body: JSON.stringify({ choice: selectedChoice })
                    });
                    const data = await response.json();
                    if (!response.ok || !data.success) throw new Error(data.error || '送出失敗');
                    setTicketNeedsCheck(data.ticketNeedsCheck === true);
                } catch(e) {
                    console.error("回傳選擇失敗", e);
                    alert(lang === "zh" ? "尚未送出成功，請重試：" + e.message : "Submission failed. Please try again.");
                    setIsSubmitting(false);
                    submitLock.current = false;
                    return;
                }

                setIsSubmitting(false);
                setReturnCountdown(20);
                setStep('completed');
            };

            const handleCancelAndGoHome = () => {
                if (submitLock.current && isSubmitting) return;
                submitLock.current = false;
                setTicketNeedsCheck(false);
                cameraAttemptRef.current++;
                if (monitorRef.current) monitorRef.current.stop();
                if (requestRef.current) { requestRef.current.abort(); requestRef.current = null; }
                clearInterval(captureTimerRef.current);
                captureTimerRef.current = null;
                setCountdown(0);
                if (stream) stream.getTracks().forEach(t => t.stop());
                setStream(null);
                setTaskId(null); setTaskToken(null);
                setCameraError(false);
                setStep('home');
            };

            useEffect(() => {
                if (step === 'completed' && taskId && qrCanvasRef.current) {
                    const downloadUrl = `${location.origin}/download.html?taskId=${encodeURIComponent(taskId)}&token=${encodeURIComponent(taskToken)}&lang=${encodeURIComponent(lang)}`;

                    new QRious({
                        element: qrCanvasRef.current,
                        value: downloadUrl,
                        size: 768,
                        background: '#ffffff',
                        foreground: '#020617',
                        level: 'H'
                    });
                }
            }, [step, taskId, taskToken, lang]);

            useEffect(() => {
                let returnTimer;
                if (step === 'completed' && returnCountdown > 0) {
                    returnTimer = setTimeout(() => {
                        setReturnCountdown(prev => prev - 1);
                    }, 1000);
                } else if (step === 'completed' && returnCountdown === 0) {
                    handleCancelAndGoHome();
                }
                return () => clearTimeout(returnTimer);
            }, [step, returnCountdown]);

            useEffect(() => {
                if (step !== 'loading' || !taskId) return;
                const monitor = TourismProgress.monitor({
                    apiBase:API_BASE_URL, taskId, taskToken,
                    onProgress:setProgress,
                    onFailure:() => {},
                    onReady:data => {
                        setImgA(`${API_BASE_URL}/api/preview/${taskId}/A`); setImgB(`${API_BASE_URL}/api/preview/${taskId}/B`);
                        setStep('choice');
                    }
                });
                monitorRef.current = monitor;
                return () => monitor.stop();
            }, [step, taskId, taskToken]);

            return (
                <div className="flex flex-col items-center justify-between min-h-[100dvh] w-full pt-3 pb-8 px-6">

                    {/* Header - 臺灣觀光品牌識別與多國語言切換 */}
                    <div className="text-center z-20 flex flex-col items-center flex-shrink-0 w-full pt-1 relative">
                        <div className="tourism-event-lockup" aria-label="2026 觀光產業數位博覽會 — Taiwan Tour Tech Wonderland">
                            <div className="tourism-event-title">2026 觀光產業數位博覽會</div>
                            <div style={{fontSize:"clamp(14px, 2vw, 22px)",fontWeight:700,lineHeight:1.4}}>12/1–12/2，圓山大飯店</div>
                            <div className="tourism-event-name-en">TAIWAN TOUR TECH WONDERLAND</div>
                        </div>
                        <div className="tourism-color-ribbon" aria-hidden="true"><span></span><span></span><span></span><span></span></div>

                        {/* 🌐 多國語言切換 (切換繁中 / 日本語 / English) */}
                        <div className="tourism-language absolute right-0 top-0 flex items-center gap-1.5 bg-stone-950/80 p-1 rounded-full border border-orange-400/30 shadow-lg backdrop-blur-md">
                            <button onClick={() => setLang('zh')} className={`lang-btn ${lang === 'zh' ? 'active' : ''}`}>繁中</button>
                            <button onClick={() => setLang('jp')} className={`lang-btn ${lang === 'jp' ? 'active' : ''}`}>日本語</button>
                            <button onClick={() => setLang('en')} className={`lang-btn ${lang === 'en' ? 'active' : ''}`}>EN</button>
                        </div>
                    </div>

                    {/* 互動內容控制中樞 */}
                    <div className="content-container z-10">

                        {step === 'home' && (
                            <div className="tourism-home text-center mt-2 sm:mt-6 flex flex-col items-center justify-start w-full">
                                <p className="text-ai-cyan text-xl sm:text-3xl md:text-4xl mb-3 tracking-[0.2em] text-glow-pulse font-bold">
                                    {t.title}
                                </p>

                                <div className="tourism-home-examples flex flex-row items-center justify-center gap-6 sm:gap-12 mb-16 w-full max-w-[800px] px-4">
                                    <div className="flex flex-col items-center">
                                        <div className="tourism-example-image w-36 h-36 sm:w-56 sm:h-56 rounded-[2rem] overflow-hidden border-2 border-ai-cyan shadow-[0_0_25px_rgba(255,107,33,0.2)] mb-4 bg-[#0f172a]/50 p-2">
                                            <img
                                                src="https://img.shoplineapp.com/media/image_clips/6a1ef28ef1bda7070f35eecc/original.png?1780413070=&owner_id=66221c5c384dbb002ec45c18"
                                                className="w-full h-full object-contain"
                                                alt="Your AI Character"
                                            />
                                        </div>
                                        <span className="text-ai-cyan font-black tracking-wider text-sm sm:text-xl drop-shadow-md">{t.avatarLabel}</span>
                                    </div>

                                    <div className="flex flex-col items-center pb-8" style={{ background: 'transparent', border: 'none', width: 'auto', height: 'auto', paddingLeft: 0, paddingRight: 0 }}>
                                        <span aria-hidden="true" className="text-4xl sm:text-6xl font-black text-[#211d80] inline-block -rotate-3 drop-shadow-[3px_3px_0_#fff128]">➜</span>
                                    </div>

                                    <div className="flex flex-col items-center">
                                        <div className="tourism-example-image w-36 h-36 sm:w-56 sm:h-56 rounded-[2rem] overflow-hidden border-2 border-white shadow-[0_0_25px_rgba(255,255,255,0.2)] mb-4 bg-[#0f172a]/50 p-2">
                                            <img
                                                src="https://img.shoplineapp.com/media/image_clips/6a1ef3c33ce472c30e346dac/original.png?1780413379=&owner_id=66221c5c384dbb002ec45c18"
                                                className="w-full h-full object-contain"
                                                alt="Live Bag Printing"
                                            />
                                        </div>
                                        <span className="text-white font-black tracking-wider text-sm sm:text-xl drop-shadow-md">{t.bagLabel}</span>
                                    </div>
                                </div>

                                <button onClick={startCamera} className="btn-cyan text-xl sm:text-3xl md:text-4xl font-black px-12 py-6 sm:py-8 rounded-full animate-pulse shadow-[0_0_35px_rgba(255,107,33,0.4)] flex flex-col items-center gap-1">
                                    <span>{t.startBtn}</span>
                                </button>
                                <div className="tourism-brand tourism-home-logo">
                                    <img src="assets/tourism-administration-logo.jpg" alt="交通部觀光署 — Taiwan Tourism Administration" />
                                </div>
                            </div>
                        )}

                        {step === 'camera' && (
                            <div className="flex flex-col items-center w-full">
                                <div className="camera-container">
                                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover absolute inset-0" style={{ transform: 'rotateY(180deg)' }} />
                                    <div className="face-guide"></div>
                                    {countdown > 0 && (
                                        <div className="absolute top-6 right-6 w-24 h-24 rounded-2xl border-2 border-ai-cyan bg-[#020617]/95 flex flex-col items-center justify-center shadow-[0_0_20px_rgba(255,107,33,0.4)]">
                                            <span className="text-[44px] font-black text-white font-mono">{countdown}</span>
                                        </div>
                                    )}
                                </div>
                                <div className="mt-8 flex gap-6 w-[85vw] sm:w-[80vw] max-w-[500px] sm:max-w-[750px] px-2">
                                    <button onClick={handleCancelAndGoHome} className="btn-cyan flex-1 py-4 sm:py-5 rounded-2xl text-base sm:text-xl font-bold flex flex-col items-center justify-center leading-tight">
                                        <span>{t.homeBtn}</span>
                                    </button>
                                    <button onClick={takePhoto} className="btn-cyan flex-[2.5] py-4 sm:py-5 rounded-2xl text-xl sm:text-3xl font-black bg-ai-cyan/20 shadow-[0_0_20px_rgba(255,107,33,0.3)] flex flex-col items-center justify-center leading-tight">
                                        <span>{t.takePhotoBtn}</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {step === 'loading' && (
                            <div className="kiosk-loading flex flex-col items-center justify-center w-full max-w-2xl">
                                <WaitingPortrait lang={lang} progress={progress} />
                                {taskId && (
                                    <div className="mt-10 mb-8 text-center w-full">
                                        <p className="text-5xl sm:text-6xl font-mono font-black text-[#211d80] drop-shadow-[3px_3px_0_#fff128]">#{taskId}</p>
                                    </div>
                                )}
                                <button onClick={handleCancelAndGoHome} className="btn-red px-8 py-3.5 rounded-2xl text-xs sm:text-base font-bold flex flex-col items-center justify-center">
                                    <span>{t.cancelBtn}</span>
                                </button>
                            </div>
                        )}

                        {step === 'choice' && (
                            <div className="flex flex-col items-center w-full max-w-[1000px] px-4">
                                <div className="text-center mb-6">
                                    <p className="text-ai-cyan text-lg sm:text-2xl font-bold tracking-widest animate-pulse">{t.pickStyleTitle}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-6 w-full mb-8">
                                    <div onClick={() => setSelectedChoice('A')} className={`choice-card p-3 rounded-3xl text-center ${selectedChoice === 'A' ? 'selected' : ''}`}>
                                        <img src={imgA} className="w-full aspect-square object-cover rounded-2xl mb-3 border border-slate-800" alt="Style A" />
                                        <span className="text-sm sm:text-2xl font-black tracking-wider block">{t.styleA}</span>
                                    </div>
                                    <div onClick={() => setSelectedChoice('B')} className={`choice-card p-3 rounded-3xl text-center ${selectedChoice === 'B' ? 'selected' : ''}`}>
                                        <img src={imgB} className="w-full aspect-square object-cover rounded-2xl mb-3 border border-slate-800" alt="Style B" />
                                        <span className="text-sm sm:text-2xl font-black tracking-wider block">{t.styleB}</span>
                                    </div>
                                </div>
                                <div className="flex gap-6 w-full sm:max-w-[700px]">
                                    <button onClick={handleCancelAndGoHome} className="btn-cyan flex-1 py-4 rounded-2xl text-xs sm:text-xl font-bold flex flex-col items-center justify-center">
                                        <span>{t.discardBtn}</span>
                                    </button>
                                    <button
                                        disabled={!selectedChoice || isSubmitting}
                                        onClick={finalizeChoice}
                                        className={`flex-[2.5] py-4 rounded-2xl text-base sm:text-2xl font-black transition-all duration-300 flex flex-col items-center justify-center ${
                                            selectedChoice
                                                ? 'btn-cyan bg-cyan-400 text-slate-950 shadow-[0_0_35px_rgba(255,107,33,0.5)]'
                                                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                        }`}
                                    >
                                        <span><i className="fa-solid fa-check mr-2"></i>{isSubmitting ? t.processing : t.confirmBtn}</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {step === 'completed' && (
                            <div className="kiosk-completed flex flex-col items-center w-full max-w-[850px] px-4 text-center">
                                <h2 className="text-3xl sm:text-5xl font-black text-ai-cyan tracking-widest mb-6 animate-pulse">{t.submittedTitle}</h2>

                                <div className="kiosk-result-panel bg-[#0f172a]/85 border-2 border-ai-cyan p-6 sm:p-8 rounded-[2.5rem] w-full mb-6 shadow-[0_0_45px_rgba(255,107,33,0.3)] flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12">

                                    <div className="flex flex-col items-center">
                                        <img src={selectedChoice === 'A' ? imgA : imgB} className="kiosk-final-image w-48 h-48 sm:w-64 sm:h-64 object-cover rounded-3xl mb-4 border-2 border-slate-700 shadow-lg" alt="Selected Style" />
                                        <p className="text-xs sm:text-sm text-slate-400 tracking-[0.2em] font-bold">{t.queueLabel}</p>
                                        <p className="text-5xl sm:text-7xl font-black text-white font-mono drop-shadow-[0_0_20px_#ff6b21]">#{taskId}</p>
                                    </div>

                                    <div className="kiosk-download-card flex flex-col items-center bg-slate-900/60 p-5 rounded-3xl border border-slate-700 w-full max-w-[280px]">
                                        <div className="p-3 bg-white rounded-2xl shadow-[0_0_20px_rgba(255,255,255,0.15)] flex items-center justify-center mb-3">
                                            <canvas ref={qrCanvasRef} className="kiosk-download-qr w-40 h-40 object-contain" aria-label={t.scanLabel}></canvas>
                                        </div>
                                        <span className="text-ai-cyan text-sm sm:text-base font-black tracking-widest mb-1">
                                            <i className="fa-solid fa-mobile-screen-button mr-1.5 animate-bounce"></i> {t.scanLabel}
                                        </span>
                                        <span className="text-[10px] sm:text-[11px] text-slate-400">{t.scanGuide}</span>
                                    </div>

                                </div>

                                {ticketNeedsCheck && <p role="status" className="text-lg font-bold mb-4">{lang === 'zh' ? '選圖已儲存，出票尚未確認，請出示此號碼洽工作人員。' : lang === 'jp' ? '選択は保存されました。番号をスタッフに見せ、整理券をご確認ください。' : 'Your choice is saved. Please show this number to our staff to check your ticket.'}</p>}
                                <div className="kiosk-return-actions">
                                <div className="flex items-center justify-center gap-3 text-ai-cyan text-sm sm:text-xl font-bold tracking-widest bg-ai-cyan/10 px-6 py-3.5 rounded-full border border-ai-cyan/30 shadow-inner">
                                    <i className="fa-solid fa-spinner animate-spin text-lg sm:text-xl"></i>
                                    <span>{returnCountdown} {t.autoReturn}</span>
                                </div>
                                <button type="button" onClick={handleCancelAndGoHome} className="btn-cyan rounded-2xl px-8 py-4 text-xl font-bold">{t.homeBtn}</button>
                                </div>
                            </div>
                        )}

                    </div>

                    {cameraError && (
                        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
                            <div className="bg-slate-900 border-2 border-rose-500 rounded-3xl p-8 max-w-md w-full text-center shadow-[0_0_45px_rgba(239,68,68,0.5)]">
                                <div className="w-20 h-20 rounded-full bg-rose-500/10 border-2 border-rose-500 flex items-center justify-center mx-auto mb-6 text-rose-500 text-4xl animate-bounce">
                                    <i className="fa-solid fa-camera"></i>
                                </div>
                                <h3 className="text-2xl font-black text-white mb-2">{lang === 'en' ? 'Please Allow Camera Access' : lang === 'jp' ? 'カメラの使用を許可してください' : '請開通相機權限'}</h3>
                                <p className="text-slate-400 text-sm leading-relaxed mb-6">
                                    {lang === 'zh' && <>機台偵測不到視訊鏡頭。請點擊瀏覽器網址列旁的「鎖頭」圖示，並將相機存取權限設為「允許」。<br/></>}
                                    <span className="text-xs font-mono text-rose-400 block mt-2">{lang === 'jp' ? 'ブラウザの設定でカメラの使用を許可してください。お困りの場合はスタッフにお声がけください。' : 'Allow camera access in your browser settings, or ask our staff for help.'}</span>
                                </p>
                                <button onClick={() => setCameraError(false)} className="btn-cyan w-full py-4 rounded-2xl font-black text-lg">
                                    {lang === 'en' || lang === 'jp' ? 'OK' : '確認 / OK'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Footer */}
                    <div className="w-full flex flex-col items-center justify-center gap-2 pt-2 z-10">
                        {step === 'home' && (
                            <div className="tourism-photo-notice w-full text-center text-xs sm:text-sm leading-relaxed px-2">
                                <p>點擊「開始體驗」，即同意照片與生成影像用於本次活動的 AI 生成、重新生成及客製製作。</p>
                                <p>照片原檔將於活動結束後 7 天內刪除；沛森不將影像用於 AI 訓練。</p>
                            </div>
                        )}
                        {step === 'home' && (
                            <details className="tourism-privacy-details text-xs sm:text-sm">
                                <summary>個資與肖像使用說明</summary>
                                <div className="tourism-privacy-content">
                                    <p>沛森保管的照片原檔與 AI 生成影像，將於本次活動全部結束後 7 天內刪除，並可能提前刪除；刪除後將無法再次提供下載。</p>
                                    <p>經您另行同意，沛森得將 AI 圖像印製於禮品上的成品照片，用於官方網站的活動案例展示，不設定固定展示期限。此類展示照片不適用前述 7 天刪除期限；您可聯絡沛森申請停止使用及撤下，不影響活動體驗資格。</p>
                                    <p>如需查詢、閱覽、申請停止蒐集、處理、利用及刪除，請聯絡沛森顧問有限公司：<a href="tel:0266039971">02-6603-9971</a>。</p>
                                </div>
                            </details>
                        )}
                        <div
                            onClick={handleCancelAndGoHome}
                            className="w-full text-center opacity-40 text-xs sm:text-sm font-mono text-ai-cyan tracking-widest cursor-default select-none active:text-white transition-colors duration-150"
                            title="工作人員專用跳轉 / Staff Reset"
                        >
                            2026
                        </div>
                    </div>
                    <canvas ref={canvasRef} className="hidden"></canvas>
                </div>
            );
        };

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    