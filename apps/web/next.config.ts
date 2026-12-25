// pptxgenjs (the PowerPoint export, built in the browser) mentions Node modules it never uses in a browser: they are left out of the browser bundle.
export default {
  transpilePackages: ['@feps/core', '@feps/db', '@feps/auth'], devIndicators: false,
  webpack(config: { resolve: { fallback?: Record<string, unknown> }; plugins: unknown[] }, { isServer, webpack }: { isServer: boolean; webpack: { NormalModuleReplacementPlugin: new (re: RegExp, fn: (r: { request: string }) => void) => unknown } }) {
    if (!isServer) {
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^node:/, r => { r.request = r.request.replace(/^node:/, ''); }));
      config.resolve.fallback = { ...config.resolve.fallback, fs: false, https: false, http: false, os: false, path: false, stream: false, 'image-size': false };
    }
    return config;
  },
};
