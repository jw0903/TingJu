// results.html页面的JavaScript功能
document.addEventListener('DOMContentLoaded', function () {
  // 获取所有音频元素
  const audioPlayers = document.querySelectorAll('.audio-player');

  // 页面加载时自动启动听写模式
  setTimeout(() => {
    const dictationBtn = document.querySelector('.dictation-btn');
    if (dictationBtn) {
      dictationBtn.click();
    }
  }, 100);

  // 为每个音频元素添加播放事件监听器
  audioPlayers.forEach(audio => {
    audio.addEventListener('play', function () {
      // 暂停其他所有音频
      pauseOtherAudios(this);
    });
  });

  // 暂停除当前音频外的其他音频
  function pauseOtherAudios(currentAudio) {
    audioPlayers.forEach(audio => {
      if (audio !== currentAudio && !audio.paused) {
        audio.pause();
      }
    });
  }

  // 主题选择功能
  const themeBtn = document.getElementById('theme-btn');
  const themeDropdown = themeBtn.nextElementSibling
  const themeOptions = themeDropdown.querySelectorAll('.option');

  // 点击主题按钮显示/隐藏下拉菜单
  if (themeBtn && themeDropdown) {
    themeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      themeDropdown.classList.toggle('show');
    });

    // 点击页面其他地方隐藏下拉菜单
    document.addEventListener('click', function (e) {
      if (!themeBtn.contains(e.target) && themeDropdown.classList.contains('show')) {
        themeDropdown.classList.remove('show');
      }
    });
  }

  // 为每个主题选项添加点击事件
  themeOptions.forEach(option => {
    option.addEventListener('click', function () {
      const theme = this.getAttribute('id');
      document.documentElement.setAttribute('data-theme', theme);
      // 保存用户选择到localStorage
      localStorage.setItem('theme', theme);
      // 隐藏下拉菜单
      if (themeDropdown) {
        themeDropdown.classList.remove('show');
      }
    });
  });

  // 页面加载时应用保存的主题
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  // 字体选择功能
  const fontBtn = document.getElementById('font-btn');
  const fontDropdown = fontBtn.nextElementSibling;
  const fontOptions = fontDropdown.querySelectorAll('.option');

  // 点击字体按钮显示/隐藏下拉菜单
  if (fontBtn && fontDropdown) {
    fontBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      fontDropdown.classList.toggle('show');
    });

    // 点击页面其他地方隐藏下拉菜单
    document.addEventListener('click', function (e) {
      if (!fontBtn.contains(e.target) && fontDropdown.classList.contains('show')) {
        fontDropdown.classList.remove('show');
      }
    });
  }

  // 为每个主题选项添加点击事件
  fontOptions.forEach(option => {
    option.addEventListener('click', function () {
      const theme = this.getAttribute('id');
      document.documentElement.setAttribute('font-theme', theme);
      // 保存用户选择到localStorage
      localStorage.setItem('font-theme', theme);
      // 隐藏下拉菜单
      if (themeDropdown) {
        themeDropdown.classList.remove('show');
      }
    });
  });

  // 页面加载时应用保存的字体主题
  const savedFontTheme = localStorage.getItem('font-theme');
  if (savedFontTheme) {
    document.documentElement.setAttribute('font-theme', savedFontTheme);
  }


  // 听写模式功能
  const dictationBtn = document.querySelector('.dictation-btn');
  if (dictationBtn) {
    dictationBtn.addEventListener('click', function () {
      const inputElements = document.querySelectorAll('.user-input');
      const sentenceElements = document.querySelectorAll('.sentence');
      const translationElements = document.querySelectorAll('.translation');
      const clearBtn = document.querySelector('.clear-btn');
      const readBtn = document.querySelector('.read-btn');

      // 显示所有输入框
      inputElements.forEach(input => {
        input.style.display = 'block';
      });

      // 玻璃模糊句子和翻译
      sentenceElements.forEach(sentence => {
        sentence.classList.add('blurry')
      });

      // translationElements.forEach(translation => {
      //     translation.classList.add('blurry')
      // });

      // 显示清空按钮，听写模式变为听读模式
      clearBtn.style.display = 'block';
      readBtn.style.display = 'block';
      dictationBtn.style.display = 'none';

      // 显示使用提示
      const statusInfo = document.getElementById('status-info');
      if (statusInfo) {
        statusInfo.innerHTML = '<span class="info">💡 听写模式已启动！按 <kbd>Enter</kbd> 检查答案，按 <kbd>Ctrl</kbd> 播放音频，按住 <kbd>Shift</kbd> 查看当前答案</span>';

        // 10秒后自动清除提示
        setTimeout(() => {
          if (statusInfo.innerHTML.includes('听写模式已启动')) {
            statusInfo.innerHTML = '';
          }
        }, 10000);
      }

      // 添加全局 Shift 键事件监听器
      setupShiftKeyListener();

      // 自动聚焦到第一个输入框
      if (inputElements.length > 0) {
        inputElements[0].focus();
      }

      // 滚动到页面顶部
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });

      // 为每个输入框添加事件监听器
      inputElements.forEach(input => {
        // 获取对应的句子
        const resultItem = input.closest('.result-item');
        const sentenceElement = resultItem.querySelector('.sentence');
        const translationElement = resultItem.querySelector('.translation');
        const originalSentence = sentenceElement.textContent.trim().replace(/^\d+\.\s*/, '');

        // 添加键盘事件监听
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            checkDictationAnswer(this, originalSentence, sentenceElement, translationElement);
          } else if (e.key === 'Control') {
            e.preventDefault();
            // 播放对应的音频
            const audio = resultItem.querySelector('.audio-player');
            if (audio) {
              // 暂停其他音频
              pauseOtherAudios(audio);
              audio.currentTime = 0;
              audio.play().catch(err => console.log('音频播放失败:', err));
            }
          }
        });

        // 保留实时输入检查（可选）
        input.addEventListener('input', function () {
          const userInput = this.value.trim();
          // 可以添加实时提示，但不自动显示答案
          if (smartTextMatch(userInput, originalSentence).isMatch) {
            this.style.borderColor = 'var(--success-color)';
          } else {
            this.style.borderColor = '';
          }
        });
      });
    });
  }

  // 清空输入框按钮功能
  const clearBtn = document.querySelector('.clear-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      const inputElements = document.querySelectorAll('.user-input');

      // 清空所有输入框的内容
      inputElements.forEach(input => {
        // 获取对应的句子和翻译元素
        const resultItem = input.closest('.result-item');
        const sentenceElement = resultItem.querySelector('.sentence');
        const translationElement = resultItem.querySelector('.translation');

        // 恢复默认样式
        input.value = '';
        input.style.backgroundColor = '';
        input.style.borderColor = '';
        input.style.outlineColor = 'var(--primary-color)';
        input.style.height = '55px';

        // 添加模糊效果
        sentenceElement.classList.add('blurry');
        // translationElement.classList.add('blurry');
      });

      // 滚动到页面顶部
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // 听读模式按钮功能
  const readBtn = document.querySelector('.read-btn');
  if (readBtn) {
    readBtn.addEventListener('click', function () {
      const inputElements = document.querySelectorAll('.user-input');
      const sentenceElements = document.querySelectorAll('.sentence');
      const translationElements = document.querySelectorAll('.translation');
      const clearBtn = document.querySelector('.clear-btn');

      // 移除 Shift 键监听器
      removeShiftKeyListener();

      // 隐藏所有输入框
      inputElements.forEach(input => {
        input.style.display = 'none';
        // 清空输入框内容并恢复默认样式
        input.value = '';
        input.style.backgroundColor = '';
        input.style.borderColor = '';
        input.style.outlineColor = 'var(--primary-color)';
      });

      // 清除句子和翻译的模糊效果
      sentenceElements.forEach(sentence => {
        sentence.classList.remove('blurry');
      });

      translationElements.forEach(translation => {
        translation.classList.remove('blurry');
      });

      // 隐藏清空按钮和听读模式按钮，显示听写模式按钮
      clearBtn.style.display = 'none';
      readBtn.style.display = 'none';
      dictationBtn.style.display = 'block';

      // 滚动到页面顶部
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // 导出功能
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', async function () {
      const infoDiv = document.getElementById('status-info');
      try {
        const response = await fetch('/export');
        if (response.ok) {
          const result = await response.json();
          if (result.status === 'success') {
            infoDiv.innerHTML = '<span class="success">✅ 导出成功！文件已保存到运行目录下: ' + result.path + '</span>';
          } else {
            infoDiv.innerHTML = '<span class="error">‼ 导出失败: ' + result.message + '</span>';
          }
        } else {
          infoDiv.innerHTML = '<span class="error">‼ 导出请求失败: ' + response.status + ' ' + response.statusText + '</span>';
        }
      } catch (error) {
        infoDiv.innerHTML = '<span class="error">‼ 导出过程出错: ' + error.message + '</span>';
      }

      // 10秒后自动清除提示信息
      setTimeout(() => {
        infoDiv.innerHTML = '';
      }, 10000); // 10000毫秒 = 10秒
    });
  }
});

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

  // 3. 设置匹配阈值
  const threshold = 0.85; // 85% 相似度就算正确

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

// 检查听写答案
function checkDictationAnswer(inputElement, originalSentence, sentenceElement, translationElement) {
  const userInput = inputElement.value.trim();

  if (!userInput) {
    // 输入为空，给个提示
    inputElement.style.borderColor = 'orange';
    setTimeout(() => {
      inputElement.style.borderColor = '';
    }, 1000);
    return;
  }

  const matchResult = smartTextMatch(userInput, originalSentence);

  if (matchResult.isMatch) {
    // 答案正确
    inputElement.style.backgroundColor = 'var(--success-bg-color)';
    inputElement.style.borderColor = 'var(--success-color)';
    inputElement.style.outlineColor = 'var(--success-color)';

    // 显示原文
    sentenceElement.classList.remove('blurry');
    translationElement.classList.remove('blurry');

    // 添加正确提示
    showDictationFeedback(inputElement, `✅ 正确！(${Math.round(matchResult.similarity * 100)}%)`, 'success');

    // 自动聚焦到下一个输入框
    setTimeout(() => {
      focusNextInput(inputElement);
    }, 800);

  } else {
    // 答案错误
    inputElement.style.backgroundColor = '#ffebee';
    inputElement.style.borderColor = '#f44336';

    let feedbackMsg = '❌ 不正确';
    if (matchResult.similarity > 0.6) {
      feedbackMsg += `，很接近了！(${Math.round(matchResult.similarity * 100)}%)`;
    }

    showDictationFeedback(inputElement, feedbackMsg, 'error');

    // 1秒后恢复样式
    setTimeout(() => {
      inputElement.style.backgroundColor = '';
      inputElement.style.borderColor = '';
    }, 2000);
  }
}

// 显示听写反馈
function showDictationFeedback(inputElement, message, type) {
  // 移除已存在的反馈
  const existingFeedback = inputElement.parentNode.querySelector('.dictation-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }

  // 创建新的反馈元素
  const feedback = document.createElement('div');
  feedback.className = `dictation-feedback ${type}`;
  feedback.textContent = message;
  feedback.style.cssText = `
    margin-top: 5px;
    padding: 5px 10px;
    border-radius: 4px;
    font-size: 14px;
    font-weight: bold;
    ${type === 'success' ? 'background-color: #d4edda; color: #155724; border: 1px solid #c3e6cb;' :
      'background-color: #f8d7da; color: #721c24; border: 1px solid #f5c6cb;'}
  `;

  // 插入反馈
  inputElement.parentNode.insertBefore(feedback, inputElement.nextSibling);

  // 3秒后自动移除
  setTimeout(() => {
    if (feedback.parentNode) {
      feedback.remove();
    }
  }, 3000);
}

// 播放指定输入框对应的音频
function playAudioForInput(inputElement, callback) {
  const resultItem = inputElement.closest('.result-item');
  const audio = resultItem.querySelector('.audio-player');

  if (audio) {
    // pauseOtherAudios(audio);
    audio.currentTime = 0;
    audio.play().catch(err => console.log('音频播放失败:', err));

    // 播放完成后执行回调
    const onEnded = () => {
      audio.removeEventListener('ended', onEnded);
      // if (callback) callback();
    };
    audio.addEventListener('ended', onEnded);

    // 最多等待3秒
    setTimeout(() => {
      audio.removeEventListener('ended', onEnded);
    }, 3000);
    if (callback) callback();
  } else if (callback) {
    callback();
  }
}

// 聚焦到下一个输入框
function focusNextInput(currentInput) {
  const allInputs = document.querySelectorAll('.user-input');
  const currentIndex = Array.from(allInputs).indexOf(currentInput);

  if (currentIndex >= 0 && currentIndex < allInputs.length - 1) {
    // 先播放当前录音，然后聚焦到下一个输入框
    playAudioForInput(currentInput, () => {
      const nextInput = allInputs[currentIndex + 1];
      nextInput.focus();
      nextInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  } else {
    // 已经是最后一个，显示完成提示
    showDictationFeedback(currentInput, '🎉 全部完成！', 'success');
  }
}
// 设置 Shift 键监听器
let shiftKeyListener = null;
let isShiftPressed = false;

function setupShiftKeyListener() {
  // 移除之前的监听器（如果存在）
  if (shiftKeyListener) {
    document.removeEventListener('keydown', shiftKeyListener.keydown);
    document.removeEventListener('keyup', shiftKeyListener.keyup);
  }

  // 创建新的监听器
  const keydownHandler = function (e) {
    if (e.key === 'Shift' && !isShiftPressed) {
      isShiftPressed = true;
      showCurrentAnswer();
    }
  };

  const keyupHandler = function (e) {
    if (e.key === 'Shift' && isShiftPressed) {
      isShiftPressed = false;
      hideCurrentAnswer();
    }
  };

  // 添加事件监听器
  document.addEventListener('keydown', keydownHandler);
  document.addEventListener('keyup', keyupHandler);

  // 保存监听器引用以便后续移除
  shiftKeyListener = {
    keydown: keydownHandler,
    keyup: keyupHandler
  };
}

// 显示当前聚焦输入框对应的答案
function showCurrentAnswer() {
  const activeInput = document.activeElement;

  // 检查当前聚焦的元素是否是输入框
  if (activeInput && activeInput.classList.contains('user-input')) {
    const resultItem = activeInput.closest('.result-item');
    if (resultItem) {
      const sentence = resultItem.querySelector('.sentence');
      const translation = resultItem.querySelector('.translation');

      // 检查是否已经正确回答
      const isAnswered = activeInput.style.backgroundColor.includes('var(--success-bg-color)') ||
        activeInput.style.borderColor.includes('var(--success-color)') ||
        activeInput.style.backgroundColor.includes('#d4edda') ||
        activeInput.style.borderColor.includes('#28a745');

      // 只对还没有正确回答的题目生效
      if (!isAnswered) {
        if (sentence && sentence.classList.contains('blurry')) {
          sentence.classList.remove('blurry');
        }

        // if (translation && translation.classList.contains('blurry')) {
        //   translation.classList.remove('blurry');
        // }
      }
    }
  }
}

// 隐藏当前聚焦输入框对应的答案
function hideCurrentAnswer() {
  const activeInput = document.activeElement;

  // 检查当前聚焦的元素是否是输入框
  if (activeInput && activeInput.classList.contains('user-input')) {
    const resultItem = activeInput.closest('.result-item');
    if (resultItem) {
      const sentence = resultItem.querySelector('.sentence');
      const translation = resultItem.querySelector('.translation');

      // 检查是否已经正确回答
      const isAnswered = activeInput.style.backgroundColor.includes('var(--success-bg-color)') ||
        activeInput.style.borderColor.includes('var(--success-color)') ||
        activeInput.style.backgroundColor.includes('#d4edda') ||
        activeInput.style.borderColor.includes('#28a745');

      // 只对还没有正确回答的题目生效
      if (!isAnswered) {
        if (sentence && !sentence.classList.contains('blurry')) {
          sentence.classList.add('blurry');
        }

        // if (translation && !translation.classList.contains('blurry')) {
        //   translation.classList.add('blurry');
        // }
      }
    }
  }
}

// 移除 Shift 键监听器
function removeShiftKeyListener() {
  if (shiftKeyListener) {
    document.removeEventListener('keydown', shiftKeyListener.keydown);
    document.removeEventListener('keyup', shiftKeyListener.keyup);
    shiftKeyListener = null;
  }
  isShiftPressed = false;
}

