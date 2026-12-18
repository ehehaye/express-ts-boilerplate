import os from 'os';

/** 收集所有非回环的 IPv4 地址，用于启动日志展示局域网访问入口。 */
export function getNetworkAddresses() {
  const addresses = [];
  const interfaces = os.networkInterfaces();

  for (const name in interfaces) {
    const ifs = interfaces[name];
    if (name !== 'lo' && ifs) {
      for (let i = 0; i < ifs.length; i++) {
        const iface = ifs[i];
        if (iface.family === 'IPv4' && !iface.internal) {
          addresses.push(iface.address);
        }
      }
    }
  }

  return addresses;
}
