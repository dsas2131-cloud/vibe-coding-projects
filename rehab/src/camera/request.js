import { isVirtualCamera } from './devices.js';

export function cameraEnvironmentError({ secure, supported, policyAllowed }) {
  if (!secure) return {
    code: 'INSECURE_CONTEXT', title: '当前访问地址无法使用摄像头',
    steps: ['本机请使用 localhost 或 127.0.0.1 地址打开页面。', '手机或其他设备访问时，请使用 HTTPS 地址。'],
    copyAddress: true, retry: false,
  };
  if (policyAllowed === false) return {
    code: 'CAMERA_POLICY_BLOCKED', title: '当前预览窗口限制了摄像头访问',
    steps: ['复制页面地址，在 Edge 或 Chrome 的独立窗口中打开后重试。', '如果页面嵌在其他网站中，需要由该网站允许摄像头访问。'],
    copyAddress: true, retry: false,
  };
  if (!supported) return {
    code: 'CAMERA_API_UNAVAILABLE', title: '当前浏览器未提供摄像头接口',
    steps: ['部分内嵌预览窗口无法调用摄像头。请复制地址，在 Edge 或 Chrome 中打开。', '在系统浏览器中点击“开启摄像头”，再允许访问。'],
    copyAddress: true, retry: false,
  };
  return null;
}

export function cameraFailure(error) {
  const code = error?.name || 'UNKNOWN_CAMERA_ERROR';
  const detail = typeof error?.message === 'string' ? error.message : '';
  switch (code) {
    case 'NotAllowedError': case 'PermissionDeniedError':
      return { code, title: '摄像头访问未获允许', steps: [
        '点击浏览器地址栏左侧的网站权限，允许使用摄像头。',
        '如仍无法开启，请检查 Windows“设置 → 隐私和安全性 → 摄像头”，允许桌面应用访问。',
        '内嵌预览可能限制授权，可复制地址在 Edge 或 Chrome 中打开。',
      ], copyAddress: true, retry: true };
    case 'NotFoundError': case 'DevicesNotFoundError':
      return { code, title: '浏览器没有找到可用摄像头', steps: [
        '确认摄像头已连接，并已打开设备上的摄像头开关。',
        '如果系统能识别设备，请在 Edge 或 Chrome 中打开页面后再试。',
      ], copyAddress: true, retry: true };
    case 'NotReadableError': case 'TrackStartError':
      return { code, title: '摄像头已找到，但暂时无法读取画面', steps: [
        '请先在“使用的摄像头”中选择 HD Webcam 等实体摄像头。',
        'WebcastMate、OBS 等虚拟摄像头需要对应软件提供视频源；未启动时可能无法取流。',
        '确认其他浏览器页面和系统“相机”已关闭摄像头，等待几秒后重试。',
        '如果其他程序已关闭但仅当前浏览器失败，请完全退出当前浏览器后重新打开；也可换用另一个浏览器。',
      ], detail, retry: true };
    case 'OverconstrainedError': case 'ConstraintNotSatisfiedError':
      return { code, title: '摄像头不支持当前画面设置', steps: ['请重试，或改用其他摄像头设备。'], retry: true };
    case 'SecurityError':
      return { code, title: '浏览器安全设置限制了摄像头', steps: [
        '复制地址，在 Edge 或 Chrome 的独立窗口中打开。',
        '检查网站摄像头权限；受管理的设备可能需要管理员允许访问。',
      ], copyAddress: true, retry: true };
    case 'AbortError':
      return { code, title: '摄像头启动被中断', steps: ['请等待设备就绪后重试，或重新连接摄像头。'], retry: true };
    default:
      return { code, detail, title: '摄像头暂时未能启动', steps: [
        '请重试。如仍失败，可复制地址在 Edge 或 Chrome 中打开。',
        '可展开“查看错误信息”，提供错误名称以便进一步排查。',
      ], copyAddress: true, retry: true };
  }
}

const once = (mediaDevices, video) => mediaDevices.getUserMedia({ video, audio: false });

// 部分 Windows 驱动释放设备较慢，短暂重试一次即可覆盖。
async function withRetry(mediaDevices, video, wait) {
  try {
    return await once(mediaDevices, video);
  } catch (error) {
    if (!['NotReadableError', 'TrackStartError'].includes(error.name)) throw error;
    await wait(700);
    return once(mediaDevices, video);
  }
}

// 默认使用设备原生格式；部分驱动会拒绝在启动前锁定帧率。
async function withNativeFallback(mediaDevices, video, wait) {
  try {
    return await withRetry(mediaDevices, video, wait);
  } catch (error) {
    if (!['OverconstrainedError', 'ConstraintNotSatisfiedError', 'TypeError'].includes(error.name)) throw error;
    return withRetry(mediaDevices, true, wait);
  }
}

export async function requestCamera(mediaDevices, deviceId = '', { wait = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
  // 用户明确指定设备时只请求该设备，失败直接报错，不静默切换。
  if (deviceId) return withRetry(mediaDevices, { deviceId: { exact: deviceId } }, wait);
  try {
    return await withNativeFallback(mediaDevices, true, wait);
  } catch (error) {
    // 未指定设备时，浏览器默认可能落在没有视频源的虚拟摄像头上；
    // 此时逐个实体设备兜底，并在界面说明实际使用的设备。
    if (!['NotReadableError', 'TrackStartError', 'NotFoundError', 'DevicesNotFoundError'].includes(error.name)) throw error;
    let cameras = [];
    try {
      const all = await mediaDevices.enumerateDevices();
      cameras = all.filter(device => device.kind === 'videoinput' && device.deviceId && !isVirtualCamera(device));
    } catch { throw error; }
    for (const camera of cameras) {
      try {
        return await once(mediaDevices, { deviceId: { exact: camera.deviceId } });
      } catch (fallbackError) {
        if (!['NotReadableError', 'TrackStartError', 'OverconstrainedError', 'ConstraintNotSatisfiedError'].includes(fallbackError.name)) throw fallbackError;
      }
    }
    throw error;
  }
}

export async function playCameraVideo(element, stream) {
  element.muted = true;
  element.playsInline = true;
  element.autoplay = true;
  if (element.srcObject !== stream) element.srcObject = stream;
  await element.play();
}

// 保守的亮度检查，只用于提示镜头遮挡或光线不足，不评价摄像头硬件。
export function isDarkFrame(pixels) {
  if (!pixels?.length) return false;
  let sum = 0, bright = 0;
  const count = pixels.length / 4;
  for (let i = 0; i < pixels.length; i += 4) {
    const luminance = pixels[i] * .2126 + pixels[i + 1] * .7152 + pixels[i + 2] * .0722;
    sum += luminance;
    if (luminance > 30) bright++;
  }
  return sum / count < 10 && bright / count < .01;
}
