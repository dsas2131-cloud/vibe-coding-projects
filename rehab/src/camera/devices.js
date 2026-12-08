export const isVirtualCamera = device => /virtual|webcastmate|obs\b|vcam|manycam|xsplit|snap camera|虚拟/i.test(device?.label || '');

// 自动选择只影响“用户没有明确指定设备”的情况：
// 优先实体 HD Webcam，其次有名称的非虚拟摄像头，再退回可用摄像头。
export function chooseCameraDevice(devices, preferredId = '') {
  const cameras = devices.filter(device => device.kind === 'videoinput' && device.deviceId);
  const preferred = cameras.find(device => device.deviceId === preferredId);
  if (preferred) return preferred.deviceId;
  const hd = cameras.find(device => /\bHD\s*Webcam\b/i.test(device.label));
  const physical = cameras.find(device => device.label && !isVirtualCamera(device));
  return (hd || physical || cameras[0])?.deviceId || '';
}

export function deviceLabel(device, index) {
  return device?.label || `摄像头 ${index + 1}（授权后显示名称）`;
}
