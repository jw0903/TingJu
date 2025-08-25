// 页面加载时就异步获取音色列表和语言列表
// let voicesPromise = fetchVoices();
let languagesPromise = fetchLanguages();

// 辅助函数：从音色名称中提取不含语言代码的部分
function getVoiceDisplayName(voiceName) {
  // 分割音色名称，例如将 "en-US-ChristopherNeural" 分割为 ["en", "US", "ChristopherNeural"]
  const parts = voiceName.split('-');

  // 如果至少有3个部分，则去除前两个部分（语言代码）
  if (parts.length >= 3) {
    return parts.slice(2).join('-');
  }

  // 否则返回原名称
  return voiceName;
}

// 异步获取音色列表的函数
async function fetchVoices(locale = 'en-US') {
  try {
    const response = await fetch(`/voices?locale=${locale}`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('获取音色列表时出错:', error);
    return { error: error.message };
  }
}

// 异步获取语言列表的函数
async function fetchLanguages() {
  try {
    const response = await fetch('/languages');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('获取语言列表时出错:', error);
    return { error: error.message };
  }
}

// 页面加载完成后填充语言列表和音色列表
document.addEventListener('DOMContentLoaded', function () {
  populateLanguages().then(() => {
    // 在语言列表加载完成后，如果已选择语言则加载对应的音色列表
    const langSelect = document.getElementById('lang-select');
    const selectedIndex = langSelect.selectedIndex;
    const selectedOption = langSelect.options[selectedIndex];
    if (langSelect && selectedOption.dataset.locale) {
      populateVoices(selectedOption.dataset.locale);
    }
  });
});

async function populateLanguages() {
  const langSelect = document.getElementById('lang-select');
  const langStatus = document.getElementById('lang-status');

  if (!langSelect) return;

  try {
    // 等待语言列表获取完成
    const data = await languagesPromise;

    if (data.error) {
      if (langStatus) {
        langStatus.innerHTML = '<span class="error">‼ 加载语言列表失败: ' + data.error + '</span>';
      }
      return;
    }

    // 清空选项
    langSelect.innerHTML = '';

    // 添加其他语言选项
    data.languages.forEach(lang => {
      const option = document.createElement('option');
      option.value = lang.code;
      option.textContent = `${lang.zh_name} ${lang.name} (${lang.locale})`;
      option.dataset.locale = lang.locale;
      langSelect.appendChild(option);
    });

    // 检查是否有检测到的语言，如果有则自动选择
    const detectedLocale = window.detectedLocale;
    if (detectedLocale) {
      const optionToSelect = langSelect.querySelector(`option[data-locale="${detectedLocale}"]`);
      if (optionToSelect) {
        optionToSelect.selected = true;
        // 触发change事件以更新音色列表
        langSelect.dispatchEvent(new Event('change'));
      }
    }

    // 添加语言选择事件监听器
    langSelect.addEventListener('change', async function () {
      const selectedIndex = langSelect.selectedIndex;
      const selectedOption = langSelect.options[selectedIndex];
      const selectedLocale = selectedOption.dataset.locale;
      if (selectedLocale) {
        await populateVoices(selectedLocale);
      } else {
        // 如果选择默认选项，则使用默认的英语音色
        await populateVoices('en-US');
      }
    });
  } catch (error) {
    if (langStatus) {
      langStatus.innerHTML = '<span class="error">‼ 加载语言列表时出错: ' + error.message + '</span>';
    }
  }
}

async function populateVoices(locale = 'en-US') {
  const voiceSelect = document.getElementById('voice-select');
  const voiceStatus = document.getElementById('voice-status');

  if (!voiceSelect) return;

  try {
    if (voiceStatus) {
      voiceStatus.innerHTML = '<span class="loading">◌ 正在加载音色列表...</span>';
    }

    // 获取指定语言的音色列表
    const data = await fetchVoices(locale);

    if (data.error) {
      if (voiceStatus) {
        voiceStatus.innerHTML = '<span class="error">‼ 加载音色列表失败: ' + data.error + '</span>';
      }
      return;
    }

    // 清空选项
    voiceSelect.innerHTML = '';

    // 判断音色列表是否为空
    if (data.voices.length === 0) {
      if (voiceStatus) {
        voiceStatus.innerHTML = '<span class="error">‼ 暂无该语言的音色</span>';
      }
      return;
    }

    // 添加其他音色选项
    data.voices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.name;

      // 确定性别显示文本
      let gender = ' (未知) ';
      if (voice.gender === 'Male') {
        gender = ' (男) ';
      } else if (voice.gender === 'Female') {
        gender = ' (女) ';
      }

      // 获取风格信息
      // let style = '无';
      // if (voice.style && voice.style.length > 0) {
      //     style = voice.style.join(', ');
      // }

      // 使用处理后的音色名称显示
      const displayName = getVoiceDisplayName(voice.name);
      option.textContent = `${displayName}${gender}`;
      voiceSelect.appendChild(option);
    });

    if (voiceStatus) {
      voiceStatus.innerHTML = '';
    }
  } catch (error) {
    if (voiceStatus) {
      voiceStatus.innerHTML = '<span class="error">‼ 加载音色列表时出错: ' + error.message + '</span>';
    }
  }
}

// 在页面加载时设置检测到的语言
window.addEventListener('DOMContentLoaded', function () {
  // 从页面中获取检测到的语言代码
  const langStatus = document.getElementById('lang-status');
  const successStatus = langStatus ? langStatus.querySelector('.success') : null;
  if (langStatus && successStatus) {
    const locale = successStatus.getAttribute('data-locale');
    if (locale && locale !== 'None') {
      window.detectedLocale = locale;
    }
  }
});

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('confirm-form');
  const textArea = document.getElementById('text-content');
  const errorDiv = document.getElementById('text-status');
  const loadingOverlay = document.getElementById('loading-overlay');

  if (form && textArea && errorDiv) {
    form.addEventListener('submit', function (e) {
      const text = textArea.value.trim();

      // 清除之前的错误信息
      errorDiv.textContent = '';

      // 检查文本是否为空
      if (!text) {
        errorDiv.innerHTML = '<span class="warning">⚠ 文本内容不能为空</span>';
        e.preventDefault();
        return false;
      }

      // 检查文本长度是否足够
      if (text.length < 5) {
        errorDiv.innerHTML = '<span class="warning">⚠ 文本内容至少需要 5 个字符</span>';
        e.preventDefault();
        return false;
      }

      // 显示加载动画
      if (loadingOverlay) {
        loadingOverlay.style.display = 'flex';
      }

      return true;
    });
  }

  // 页面加载时应用保存的主题
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  // 页面加载时应用保存的字体主题
  const savedFontTheme = localStorage.getItem('font-theme');
  if (savedFontTheme) {
    document.documentElement.setAttribute('font-theme', savedFontTheme);
  }
});// 练习模式相关变量
let practiceData = [];
let currentSentenceIndex = 0;
let correctCount = 0;
let wrongCount = 0;

// 模式切换功能
document.addEventListener('DOMContentLoaded', function () {
  const editModeBtn = document.getElementById('edit-mode-btn');
  const practiceModeBtn = document.getElementById('practice-mode-btn');
  const editMode = document.getElementById('edit-mode');
  const practiceMode = document.getElementById('practice-mode');

  if (editModeBtn && practiceModeBtn && editMode && practiceMode) {
    editModeBtn.addEventListener('click', function () {
      switchMode('edit');
    });

    practiceModeBtn.addEventListener('click', function () {
      switchMode('practice');
    });
  }

  // 初始化练习模式功能
  initPracticeMode();
});

function switchMode(mode) {
  const editModeBtn = document.getElementById('edit-mode-btn');
  const practiceModeBtn = document.getElementById('practice-mode-btn');
  const editMode = document.getElementById('edit-mode');
  const practiceMode = document.getElementById('practice-mode');

  if (mode === 'edit') {
    editModeBtn.classList.add('active');
    practiceModeBtn.classList.remove('active');
    editMode.style.display = 'block';
    practiceMode.style.display = 'none';
  } else if (mode === 'practice') {
    editModeBtn.classList.remove('active');
    practiceModeBtn.classList.add('active');
    editMode.style.display = 'none';
    practiceMode.style.display = 'block';

    // 检查是否有练习数据
    if (practiceData.length === 0) {
      loadPracticeData();
    }
  }
}

function initPracticeMode() {
  const practiceInput = document.getElementById('practice-input');
  const showAnswerBtn = document.getElementById('show-answer-btn');
  const nextSentenceBtn = document.getElementById('next-sentence-btn');
  const restartPracticeBtn = document.getElementById('restart-practice-btn');

  if (practiceInput) {
    practiceInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        // Enter: 检查答案
        checkAnswer();
      } else if (e.key === 'Control' || e.ctrlKey) {
        e.preventDefault();
        // Ctrl: 播放当前音频
        playCurrentAudio();
      }
    });
  }

  if (showAnswerBtn) {
    showAnswerBtn.addEventListener('click', showAnswer);
  }

  if (nextSentenceBtn) {
    nextSentenceBtn.addEventListener('click', nextSentence);
  }

  if (restartPracticeBtn) {
    restartPracticeBtn.addEventListener('click', restartPractice);
  }
}

function loadPracticeData() {
  // 尝试从 localStorage 加载之前生成的数据
  const savedData = localStorage.getItem('tingju_practice_data');
  if (savedData) {
    try {
      practiceData = JSON.parse(savedData);
      if (practiceData.length > 0) {
        startPractice();
        return;
      }
    } catch (e) {
      console.error('解析练习数据失败:', e);
    }
  }

  // 如果没有数据，显示提示
  showFeedback('请先在编辑模式中输入文本并生成翻译', 'info');
}

function startPractice() {
  currentSentenceIndex = 0;
  correctCount = 0;
  wrongCount = 0;
  updateStats();
  showCurrentSentence();
}

function showCurrentSentence() {
  if (currentSentenceIndex >= practiceData.length) {
    showPracticeComplete();
    return;
  }

  const currentData = practiceData[currentSentenceIndex];
  const translationDiv = document.getElementById('current-translation');
  const practiceInput = document.getElementById('practice-input');
  const originalDisplay = document.getElementById('original-display');
  const nextBtn = document.getElementById('next-sentence-btn');
  const audio = document.getElementById('practice-audio');

  if (translationDiv) {
    translationDiv.textContent = currentData.translation;
  }

  if (practiceInput) {
    practiceInput.value = '';
    practiceInput.focus();
  }

  // 设置音频源
  if (audio && currentData.audio_path) {
    audio.src = '/' + currentData.audio_path;
  }

  if (originalDisplay) {
    originalDisplay.style.display = 'none';
  }

  if (nextBtn) {
    nextBtn.style.display = 'none';
  }

  clearFeedback();
  updateStats();
}

function checkAnswer() {
  const practiceInput = document.getElementById('practice-input');
  if (!practiceInput) return;

  const userInput = practiceInput.value.trim();
  if (!userInput) {
    showFeedback('请输入答案', 'info');
    return;
  }

  const currentData = practiceData[currentSentenceIndex];
  const originalSentence = currentData.sentence;

  // 智能匹配检查
  const matchResult = smartTextMatch(userInput, originalSentence);

  if (matchResult.isMatch) {
    correctCount++;
    let feedbackMsg = '✅ 正确！';
    if (matchResult.similarity < 1.0) {
      feedbackMsg += ` (相似度: ${Math.round(matchResult.similarity * 100)}%)`;
    }
    showFeedback(feedbackMsg, 'correct');

    // 显示答案
    showAnswer();

    // 检查是否启用自动跳转
    const autoAdvanceCheckbox = document.getElementById('auto-advance');
    const shouldAutoAdvance = autoAdvanceCheckbox ? autoAdvanceCheckbox.checked : true;

    if (shouldAutoAdvance) {
      // 自动跳转到下一句并聚焦输入框
      setTimeout(() => {
        nextSentence();
        // 确保输入框获得焦点
        const nextInput = document.getElementById('practice-input');
        if (nextInput) {
          nextInput.focus();
        }
      }, 1000); // 给用户1秒时间看答案
    } else {
      // 不自动跳转，显示下一题按钮
      const nextBtn = document.getElementById('next-sentence-btn');
      if (nextBtn) {
        nextBtn.style.display = 'inline-block';
      }
    }
  } else {
    wrongCount++;
    let feedbackMsg = '❌ 不正确';
    if (matchResult.similarity > 0.6) {
      feedbackMsg += `，很接近了！(相似度: ${Math.round(matchResult.similarity * 100)}%)`;
    }
    showFeedback(feedbackMsg + '，请再试一次或查看答案', 'incorrect');
    showAnswer();
  }

  updateStats();
}

// 智能文本匹配函数
function smartTextMatch(userText, originalText) {
  // 1. 完全匹配（忽略大小写和标点）
  const normalizedUser = normalizeText(userText);
  const normalizedOriginal = normalizeText(originalText);

  if (normalizedUser === normalizedOriginal) {
    return { isMatch: true, similarity: 1.0 };
  }

  // 2. 计算相似度
  const similarity = calculateSimilarity(normalizedUser, normalizedOriginal);

  // 3. 获取用户设置的匹配阈值
  const strictnessSelect = document.getElementById('match-strictness');
  const threshold = strictnessSelect ? parseFloat(strictnessSelect.value) : 0.85;

  return {
    isMatch: similarity >= threshold,
    similarity: similarity
  };
}

// 改进的文本标准化函数
function normalizeText(text) {
  return text
    .toLowerCase() // 转小写
    .replace(/['']/g, "'") // 统一引号
    .replace(/[""]/g, '"') // 统一双引号
    .replace(/[–—]/g, '-') // 统一破折号
    // 处理常见缩写
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bisn't\b/g, 'is not')
    .replace(/\baren't\b/g, 'are not')
    .replace(/\bwasn't\b/g, 'was not')
    .replace(/\bweren't\b/g, 'were not')
    .replace(/\bhasn't\b/g, 'has not')
    .replace(/\bhaven't\b/g, 'have not')
    .replace(/\bhadn't\b/g, 'had not')
    .replace(/\bshouldn't\b/g, 'should not')
    .replace(/\bwouldn't\b/g, 'would not')
    .replace(/\bcouldn't\b/g, 'could not')
    .replace(/\bmightn't\b/g, 'might not')
    .replace(/\bmustn't\b/g, 'must not')
    .replace(/\bneedn't\b/g, 'need not')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\byou're\b/g, 'you are')
    .replace(/\bhe's\b/g, 'he is')
    .replace(/\bshe's\b/g, 'she is')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bwe're\b/g, 'we are')
    .replace(/\bthey're\b/g, 'they are')
    .replace(/\bi've\b/g, 'i have')
    .replace(/\byou've\b/g, 'you have')
    .replace(/\bwe've\b/g, 'we have')
    .replace(/\bthey've\b/g, 'they have')
    .replace(/\bi'll\b/g, 'i will')
    .replace(/\byou'll\b/g, 'you will')
    .replace(/\bhe'll\b/g, 'he will')
    .replace(/\bshe'll\b/g, 'she will')
    .replace(/\bit'll\b/g, 'it will')
    .replace(/\bwe'll\b/g, 'we will')
    .replace(/\bthey'll\b/g, 'they will')
    .replace(/\bi'd\b/g, 'i would')
    .replace(/\byou'd\b/g, 'you would')
    .replace(/\bhe'd\b/g, 'he would')
    .replace(/\bshe'd\b/g, 'she would')
    .replace(/\bit'd\b/g, 'it would')
    .replace(/\bwe'd\b/g, 'we would')
    .replace(/\bthey'd\b/g, 'they would')
    .replace(/\s+/g, ' ') // 标准化空格
    .replace(/[^\w\s]/g, '') // 移除所有标点符号
    .trim(); // 去除首尾空格
}

// 计算两个字符串的相似度（使用编辑距离算法）
function calculateSimilarity(str1, str2) {
  if (str1 === str2) return 1.0;
  if (str1.length === 0 || str2.length === 0) return 0.0;

  // 使用 Levenshtein 距离算法
  const matrix = [];
  const len1 = str1.length;
  const len2 = str2.length;

  // 初始化矩阵
  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  // 填充矩阵
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,     // 删除
        matrix[i][j - 1] + 1,     // 插入
        matrix[i - 1][j - 1] + cost // 替换
      );
    }
  }

  const distance = matrix[len1][len2];
  const maxLength = Math.max(len1, len2);

  return (maxLength - distance) / maxLength;
}

// 单词级别的匹配检查（作为备用方案）
function wordLevelMatch(userText, originalText) {
  const userWords = normalizeText(userText).split(' ').filter(word => word.length > 0);
  const originalWords = normalizeText(originalText).split(' ').filter(word => word.length > 0);

  if (userWords.length === 0 || originalWords.length === 0) return 0;

  let matchedWords = 0;
  const usedIndices = new Set();

  for (const userWord of userWords) {
    for (let i = 0; i < originalWords.length; i++) {
      if (!usedIndices.has(i) && userWord === originalWords[i]) {
        matchedWords++;
        usedIndices.add(i);
        break;
      }
    }
  }

  return matchedWords / Math.max(userWords.length, originalWords.length);
}

function showAnswer() {
  const currentData = practiceData[currentSentenceIndex];
  const originalDiv = document.getElementById('current-original');
  const originalDisplay = document.getElementById('original-display');
  const nextBtn = document.getElementById('next-sentence-btn');

  if (originalDiv) {
    originalDiv.textContent = currentData.sentence;
  }

  if (originalDisplay) {
    originalDisplay.style.display = 'block';
  }

  if (nextBtn) {
    nextBtn.style.display = 'inline-block';
  }
}

function nextSentence() {
  currentSentenceIndex++;
  showCurrentSentence();
}

function restartPractice() {
  if (practiceData.length > 0) {
    startPractice();
  } else {
    loadPracticeData();
  }
}

function showPracticeComplete() {
  const accuracy = practiceData.length > 0 ? Math.round((correctCount / practiceData.length) * 100) : 0;
  showFeedback(`🎉 练习完成！正确率: ${accuracy}% (${correctCount}/${practiceData.length})`, 'correct');

  const nextBtn = document.getElementById('next-sentence-btn');
  if (nextBtn) {
    nextBtn.style.display = 'none';
  }
}

function updateStats() {
  const currentIndexSpan = document.getElementById('current-index');
  const totalSentencesSpan = document.getElementById('total-sentences');
  const correctCountSpan = document.getElementById('correct-count');
  const wrongCountSpan = document.getElementById('wrong-count');

  if (currentIndexSpan) {
    currentIndexSpan.textContent = Math.min(currentSentenceIndex + 1, practiceData.length);
  }

  if (totalSentencesSpan) {
    totalSentencesSpan.textContent = practiceData.length;
  }

  if (correctCountSpan) {
    correctCountSpan.textContent = correctCount;
  }

  if (wrongCountSpan) {
    wrongCountSpan.textContent = wrongCount;
  }
}

function showFeedback(message, type) {
  const feedback = document.getElementById('feedback');
  if (feedback) {
    feedback.textContent = message;
    feedback.className = `feedback ${type}`;
  }
}

function clearFeedback() {
  const feedback = document.getElementById('feedback');
  if (feedback) {
    feedback.textContent = '';
    feedback.className = 'feedback';
  }
}

// 监听生成完成事件，保存练习数据
window.addEventListener('beforeunload', function () {
  // 这里可以添加保存当前练习进度的逻辑
});

// 添加一个函数来设置练习数据（从其他页面调用）
window.setPracticeData = function (data) {
  practiceData = data;
  localStorage.setItem('tingju_practice_data', JSON.stringify(data));
};// 播放
当前音频
function playCurrentAudio() {
  const audio = document.getElementById('practice-audio');
  if (audio && audio.src) {
    audio.currentTime = 0; // 重置到开始
    audio.play().catch(e => {
      console.log('音频播放失败:', e);
      showFeedback('音频播放失败，请检查音频文件', 'info');
    });
  } else {
    showFeedback('当前没有可播放的音频', 'info');
  }
}