module.exports = {
  apps: [{
    name: "tramita",
    cwd: "/srv/tramita/actual",
    script: "node_modules/next/dist/bin/next",
    // -H: sólo en 127.0.0.1. Sin eso, next escucha en todas las interfaces.
    args: "start -p 3022 -H 127.0.0.1",
    env: { NODE_ENV: "production" },
    max_memory_restart: "1G",
    error_file: "/srv/tramita/registros/error.log",
    out_file: "/srv/tramita/registros/salida.log",
  }],
};
