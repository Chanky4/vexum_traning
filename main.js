/**
 * 講義音声ノートAI (main.js)
 * --------------------------------------------------
 * Gemini APIを用いた音声文字起こし及び自動要約・要点作成のフロントエンドロジック。
 */

document.addEventListener('DOMContentLoaded', () => {
    // UI Elements - Settings
    const btnToggleSettings = document.getElementById('btn-toggle-settings');
    const settingsSection = document.getElementById('settings-section');
    const inputApiKey = document.getElementById('input-api-key');
    const btnToggleKeyVisibility = document.getElementById('btn-toggle-key-visibility');
    const selectModel = document.getElementById('select-model');
    const btnSaveSettings = document.getElementById('btn-save-settings');
    const btnClearSettings = document.getElementById('btn-clear-settings');
    const keyStatusBadge = document.getElementById('key-status-badge');

    // UI Elements - Inputs
    const inputLectureName = document.getElementById('input-lecture-name');
    const dropZone = document.getElementById('drop-zone');
    const inputAudioFile = document.getElementById('input-audio-file');
    const selectedFileInfo = document.getElementById('selected-file-info');
    const selectedFileName = document.getElementById('selected-file-name');
    const selectedFileSize = document.getElementById('selected-file-size');
    const btnRemoveFile = document.getElementById('btn-remove-file');
    const btnProcessAudio = document.getElementById('btn-process-audio');
    const btnText = document.getElementById('btn-text');
    const loadingSpinner = document.getElementById('loading-spinner');

    // UI Elements - Processing & Steps
    const processingSection = document.getElementById('processing-section');
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    const step3 = document.getElementById('step-3');
    const loadingBarProgress = document.getElementById('loading-bar-progress');

    // UI Elements - Results
    const resultsSection = document.getElementById('results-section');
    const tabSummary = document.getElementById('tab-summary');
    const tabTranscription = document.getElementById('tab-transcription');
    const panelSummary = document.getElementById('panel-summary');
    const panelTranscription = document.getElementById('panel-transcription');
    const resultLectureTitle = document.getElementById('result-lecture-title');
    const outputSummary = document.getElementById('output-summary');
    const outputPoints = document.getElementById('output-points');
    const outputTranscription = document.getElementById('output-transcription');
    const btnCopySummary = document.getElementById('btn-copy-summary');
    const btnCopyTranscription = document.getElementById('btn-copy-transcription');

    // UI Elements - Toast
    const toast = document.getElementById('toast');

    // State Variables
    let selectedFile = null;
    let apiKey = '';

    // ==========================================================================
    // 1. Settings & API Key Management
    // ==========================================================================
    
    // Load Saved Settings from localStorage
    function loadSavedSettings() {
        const savedKey = localStorage.getItem('gemini_api_key');
        const savedModel = localStorage.getItem('gemini_model');
        
        if (savedKey) {
            apiKey = savedKey;
            inputApiKey.value = savedKey;
            updateKeyBadge(true);
        } else {
            apiKey = '';
            inputApiKey.value = '';
            updateKeyBadge(false);
            // Default reveal settings if key is missing to assist new user
            settingsSection.classList.remove('hidden');
        }

        if (savedModel) {
            selectModel.value = savedModel;
        } else {
            selectModel.value = 'gemini-3.5-flash'; // Default
        }
    }

    function updateKeyBadge(isSaved) {
        if (isSaved) {
            keyStatusBadge.textContent = '保存済み';
            keyStatusBadge.className = 'badge saved';
        } else {
            keyStatusBadge.textContent = '未設定';
            keyStatusBadge.className = 'badge';
        }
    }

    // Toggle Settings Section Open/Close
    btnToggleSettings.addEventListener('click', () => {
        settingsSection.classList.toggle('hidden');
    });

    // Toggle API Key Masking
    btnToggleKeyVisibility.addEventListener('click', () => {
        if (inputApiKey.type === 'password') {
            inputApiKey.type = 'text';
            btnToggleKeyVisibility.textContent = '隠す';
        } else {
            inputApiKey.type = 'password';
            btnToggleKeyVisibility.textContent = '表示';
        }
    });

    // Save Settings
    btnSaveSettings.addEventListener('click', () => {
        const keyVal = inputApiKey.value.trim();
        const modelVal = selectModel.value;

        if (!keyVal) {
            showToast('APIキーを入力してください', true);
            return;
        }

        localStorage.setItem('gemini_api_key', keyVal);
        localStorage.setItem('gemini_model', modelVal);
        apiKey = keyVal;
        
        updateKeyBadge(true);
        showToast('設定を保存しました');
        
        // Auto-close settings after save for clean workflow
        setTimeout(() => {
            settingsSection.classList.add('hidden');
        }, 800);
    });

    // Clear Settings
    btnClearSettings.addEventListener('click', () => {
        localStorage.removeItem('gemini_api_key');
        localStorage.removeItem('gemini_model');
        apiKey = '';
        inputApiKey.value = '';
        selectModel.value = 'gemini-3.5-flash';
        
        updateKeyBadge(false);
        showToast('設定をリセットしました');
    });

    // ==========================================================================
    // 2. Audio File Selection & Drag & Drop Handling
    // ==========================================================================
    
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Highlight drop zone on dragover
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    // Handle dropped files
    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    // Handle selected files
    inputAudioFile.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    function handleFile(file) {
        // Validate MIME type or file extension (safeguard for iOS file selection quirks)
        const allowedExtensions = ['.mp3', '.wav', '.m4a', '.caf', '.webm', '.ogg'];
        const fileExtension = file.name.slice(((file.name.lastIndexOf(".") - 1) >>> 0) + 2).toLowerCase();
        const isAudioType = file.type.startsWith('audio/');
        const isAllowedExtension = allowedExtensions.includes('.' + fileExtension);

        if (!isAudioType && !isAllowedExtension) {
            showToast('音声ファイルのみ選択可能です。', true);
            return;
        }

        // Limit size to 25MB to keep it safe for inline base64
        const maxBytes = 25 * 1024 * 1024;
        if (file.size > maxBytes) {
            showToast('ファイルサイズは25MB以下にしてください。', true);
            return;
        }

        selectedFile = file;
        selectedFileName.textContent = file.name;
        selectedFileSize.textContent = `(${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
        
        // Update UI
        dropZone.classList.add('hidden');
        selectedFileInfo.classList.remove('hidden');
    }

    // Remove File Selection
    btnRemoveFile.addEventListener('click', () => {
        selectedFile = null;
        inputAudioFile.value = '';
        
        dropZone.classList.remove('hidden');
        selectedFileInfo.classList.add('hidden');
    });

    // ==========================================================================
    // 3. Audio Processing & Gemini REST API Calls
    // ==========================================================================
    
    btnProcessAudio.addEventListener('click', async () => {
        // Validation Checks
        if (!apiKey) {
            showToast('設定からGemini APIキーを入力してください', true);
            settingsSection.classList.remove('hidden');
            settingsSection.scrollIntoView({ behavior: 'smooth' });
            return;
        }

        if (!selectedFile) {
            showToast('音声ファイルを選択してください', true);
            return;
        }

        // Setup Processing UI
        setButtonState(true);
        resultsSection.classList.add('hidden');
        processingSection.classList.remove('hidden');
        updateProgressSteps(1, 15);

        try {
            // STEP 1: Load and convert audio file to base64
            updateProgressStatus(step1, 'active');
            const audioData = await readAudioAsBase64(selectedFile);
            updateProgressStatus(step1, 'completed');
            updateProgressSteps(2, 40);

            // STEP 2: Call Gemini API for Audio Transcription
            updateProgressStatus(step2, 'active');
            const transcriptionText = await callGeminiTranscription(audioData, selectedFile.type);
            
            // Render text in DOM (and strip formatting placeholder)
            outputTranscription.textContent = transcriptionText;
            outputTranscription.classList.remove('placeholder');
            
            updateProgressStatus(step2, 'completed');
            updateProgressSteps(3, 75);

            // STEP 3: Call Gemini API to Summarize & Extract Key Points
            updateProgressStatus(step3, 'active');
            const summaryData = await callGeminiSummary(transcriptionText);
            
            // Render summary and points
            outputSummary.textContent = summaryData.summary;
            outputSummary.classList.remove('placeholder');
            
            outputPoints.textContent = summaryData.points;
            outputPoints.classList.remove('placeholder');

            updateProgressStatus(step3, 'completed');
            updateProgressSteps(4, 100);

            // Complete Flow
            setTimeout(() => {
                processingSection.classList.add('hidden');
                
                // Set result title
                const titleVal = inputLectureName.value.trim();
                const currentDate = new Date().toLocaleDateString('ja-JP', { month: '2-digit', day: '2-digit' });
                resultLectureTitle.textContent = titleVal ? `${titleVal} (${currentDate})` : `講義ノート (${currentDate})`;
                
                resultsSection.classList.remove('hidden');
                resultsSection.scrollIntoView({ behavior: 'smooth' });
                setButtonState(false);
            }, 500);

        } catch (error) {
            console.error('Processing failed:', error);
            showToast(error.message || 'エラーが発生しました。設定やファイルを確認してください。', true);
            
            // Reset UI
            processingSection.classList.add('hidden');
            setButtonState(false);
        }
    });

    // Helper: Read file as Base64 Data URL
    function readAudioAsBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                // Strips 'data:audio/mp3;base64,' prefix
                const base64Data = reader.result.split(',')[1];
                resolve(base64Data);
            };
            reader.onerror = error => reject(new Error('ファイルの読み込みに失敗しました。'));
        });
    }

    // Helper: Update processing status bar & text
    function updateProgressStatus(stepEl, statusClass) {
        stepEl.className = `step ${statusClass}`;
    }

    function updateProgressSteps(stepIndex, percentage) {
        loadingBarProgress.style.width = `${percentage}%`;
    }

    function setButtonState(isLoading) {
        if (isLoading) {
            btnProcessAudio.disabled = true;
            btnText.textContent = '生成中...';
            loadingSpinner.classList.remove('hidden');
        } else {
            btnProcessAudio.disabled = false;
            btnText.textContent = '🚀 ノートを生成する';
            loadingSpinner.classList.add('hidden');
        }
    }

    // Call Gemini API - Full Transcription
    async function callGeminiTranscription(base64Data, mimeType) {
        const model = selectModel.value;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        
        const payload = {
            contents: [{
                parts: [
                    {
                        text: "添付された音声ファイルの発話をすべて、日本語で一言一部正確に文字起こししてください。前置きや解説、余計な挨拶は一切省き、文字起こしテキストのみを出力してください。聞き取りにくい部分は前後の文脈で補完してください。"
                    },
                    {
                        inlineData: {
                            mimeType: mimeType,
                            data: base64Data
                        }
                    }
                ]
            }]
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errMsg = errData.error?.message || `APIエラー (ステータスコード: ${response.status})`;
            throw new Error(`文字起こしAPIでエラーが発生しました: ${errMsg}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!text) {
            throw new Error('文字起こし結果が空でした。音声に会話が含まれているか確認してください。');
        }
        return text.trim();
    }

    // Call Gemini API - Summary and Key Points
    async function callGeminiSummary(transcriptionText) {
        const model = selectModel.value;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const systemPrompt = `以下の文字起こしテキストをもとに、必ず次のフォーマットに沿って日本語で要約と要点を出力してください。余計な挨拶や指示に対する自己評価などの前置きは完全に省いてください。

---SUMMARY---
(ここに講義全体を3文以内で簡潔にまとめた要約文を記述してください)

---POINTS---
・ (ここに要点1を記述)
・ (ここに要点2を記述)
・ (ここに要点3を記述)
(要点は3〜5個の箇条書きにして出力してください)

【文字起こしテキスト】
${transcriptionText}`;

        const payload = {
            contents: [{
                parts: [{ text: systemPrompt }]
            }]
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errMsg = errData.error?.message || `APIエラー (ステータスコード: ${response.status})`;
            throw new Error(`要約APIでエラーが発生しました: ${errMsg}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        
        // Parse the custom summary and points from response
        let summary = '要約の生成に失敗しました。';
        let points = '要点の生成に失敗しました。';

        if (text.includes('---SUMMARY---') && text.includes('---POINTS---')) {
            const parts = text.split('---POINTS---');
            summary = parts[0].replace('---SUMMARY---', '').trim();
            points = parts[1] ? parts[1].trim() : '';
        } else {
            // Fallback: If model ignores delimiters, output raw response
            summary = text.split('\n\n')[0] || text;
            points = text.substring(summary.length).trim();
        }

        return { summary, points };
    }

    // ==========================================================================
    // 4. Tab Navigation Logic
    // ==========================================================================
    
    tabSummary.addEventListener('click', () => {
        switchTab(tabSummary, panelSummary, tabTranscription, panelTranscription);
    });

    tabTranscription.addEventListener('click', () => {
        switchTab(tabTranscription, panelTranscription, tabSummary, panelSummary);
    });

    function switchTab(activeTab, activePanel, inactiveTab, inactivePanel) {
        activeTab.classList.add('active');
        activePanel.classList.add('active');
        inactiveTab.classList.remove('active');
        inactivePanel.classList.remove('active');
    }

    // ==========================================================================
    // 5. Copy to Clipboard Utility
    // ==========================================================================
    
    btnCopySummary.addEventListener('click', () => {
        const textToCopy = `【3行要約】\n${outputSummary.textContent.trim()}\n\n【重要なポイント】\n${outputPoints.textContent.trim()}`;
        copyToClipboard(textToCopy, btnCopySummary);
    });

    btnCopyTranscription.addEventListener('click', () => {
        const textToCopy = outputTranscription.textContent.trim();
        copyToClipboard(textToCopy, btnCopyTranscription);
    });

    function copyToClipboard(text, btnElement) {
        if (!text || text.includes('はここに表示されます')) {
            showToast('コピーする内容がありません', true);
            return;
        }

        navigator.clipboard.writeText(text).then(() => {
            showToast('クリップボードにコピーしました！');
            
            // Micro-animation button response
            const originalHtml = btnElement.innerHTML;
            btnElement.innerHTML = `<span class="copy-icon">✓</span> コピー完了`;
            btnElement.style.borderColor = 'var(--success)';
            btnElement.style.color = 'var(--success)';
            
            setTimeout(() => {
                btnElement.innerHTML = originalHtml;
                btnElement.style.borderColor = '';
                btnElement.style.color = '';
            }, 2000);
        }).catch(err => {
            console.error('Clipboard copy failed:', err);
            showToast('コピーできませんでした。ブラウザの権限を確認してください。', true);
        });
    }

    // Helper: Show custom visual toast message
    function showToast(message, isError = false) {
        toast.textContent = message;
        if (isError) {
            toast.style.background = 'var(--error)';
            toast.style.boxShadow = '0 10px 20px rgba(239, 68, 68, 0.2)';
        } else {
            toast.style.background = 'var(--success)';
            toast.style.boxShadow = '0 10px 20px rgba(16, 185, 129, 0.2)';
        }
        
        toast.className = 'toast show';
        
        setTimeout(() => {
            toast.className = 'toast hidden';
        }, 2500);
    }

    // Initialize application settings
    loadSavedSettings();
});
