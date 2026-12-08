import { useCallback, useEffect, useRef, useState } from 'react';
import { cameraEnvironmentError, cameraFailure, requestCamera } from './request.js';
import { CameraSession } from './session.js';
import { chooseCameraDevice } from './devices.js';

export default function useCamera() {
  const [stream, setStream] = useState(null);
  const [state, setState] = useState('idle');
  const [error, setError] = useState(null);
  const [devices, setDevices] = useState([]);
  const [deviceId, setDeviceId] = useState('');
  const chosenDevice = useRef('');
  const preferredDevice = useRef('');
  const deviceList = useRef([]);
  const mounted = useRef(false);
  const request = useRef(0);
  const activeStream = useRef(null);
  const session = useRef(null);
  if (!session.current) session.current = new CameraSession(id => requestCamera(navigator.mediaDevices, id));

  const refreshDevices = useCallback(async () => {
    try {
      const available = await navigator.mediaDevices?.enumerateDevices();
      if (!mounted.current) return [];
      const cameras = (available || []).filter(device => device.kind === 'videoinput');
      deviceList.current = cameras;
      setDevices(cameras);
      const liveDevice = activeStream.current?.getVideoTracks()[0]?.getSettings?.().deviceId;
      const selected = chooseCameraDevice(cameras, liveDevice || preferredDevice.current);
      chosenDevice.current = selected;
      setDeviceId(selected);
      return cameras;
    } catch { return deviceList.current; }
  }, []);

  function release() {
    session.current.stop();
    activeStream.current = null;
  }

  function stop() {
    request.current++;
    release();
    setStream(null);
    setState('idle');
    setError(null);
  }

  async function open(selectedDevice) {
    // 按钮点击传入事件对象；下拉选择传入明确的 deviceId。
    const explicit = typeof selectedDevice === 'string' ? selectedDevice : null;
    if (explicit !== null) { preferredDevice.current = explicit; chosenDevice.current = explicit; setDeviceId(explicit); }
    const current = ++request.current;
    release();
    setStream(null);
    setError(null);
    const policy = document.permissionsPolicy || document.featurePolicy;
    const problem = cameraEnvironmentError({
      secure: window.isSecureContext,
      supported: typeof navigator.mediaDevices?.getUserMedia === 'function',
      policyAllowed: policy?.allowsFeature?.('camera'),
    });
    if (problem) { setState('error'); setError(problem); return; }
    setState('loading');
    try {
      const cameras = await refreshDevices();
      if (current !== request.current) return;
      const requestedDevice = explicit ?? chooseCameraDevice(cameras, chosenDevice.current);
      chosenDevice.current = requestedDevice;
      setDeviceId(requestedDevice);
      const media = await session.current.open(requestedDevice);
      if (!media) return;
      if (current !== request.current) { media.getTracks().forEach(track => track.stop()); return; }
      activeStream.current = media;
      media.getVideoTracks().forEach(track => track.addEventListener('ended', () => {
        if (current !== request.current) return;
        release();
        setStream(null);
        setState('error');
        setError({ code: 'CAMERA_DISCONNECTED', title: '摄像头连接已断开', steps: ['请检查设备连接及网站权限，然后重试。'], retry: true });
      }, { once: true }));
      setStream(media);
      setState('ready');
      chosenDevice.current = media.getVideoTracks()[0]?.getSettings?.().deviceId || requestedDevice;
      setDeviceId(chosenDevice.current);
      await refreshDevices();
    } catch (failure) {
      if (current !== request.current) return;
      setState('error');
      const selected = deviceList.current.find(device => device.deviceId === chosenDevice.current);
      setError({ ...cameraFailure(failure), deviceLabel: selected?.label || '' });
      await refreshDevices();
    }
  }

  function selectDevice(id) {
    preferredDevice.current = id;
    chosenDevice.current = id;
    setDeviceId(id);
    setError(null);
    if (activeStream.current) return open(id);
    setState('idle');
  }

  useEffect(() => {
    mounted.current = true;
    refreshDevices();
    function onVisible() { if (!document.hidden) refreshDevices(); }
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshDevices);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      mounted.current = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshDevices);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshDevices]);

  useEffect(() => {
    function leavePage() { request.current++; release(); setStream(null); setState('idle'); setError(null); }
    window.addEventListener('pagehide', leavePage);
    return () => { window.removeEventListener('pagehide', leavePage); request.current++; release(); };
  }, []);
  return { stream, state, error, open, stop, devices, deviceId, selectDevice, refreshDevices };
}
