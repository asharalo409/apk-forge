# APK Forge dedicated build worker (optional — GitHub Actions is the default
# zero-budget runner). Runs untrusted projects only inside this container,
# in a temporary job directory that is deleted after every build.
FROM node:20-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends \
      openjdk-17-jdk-headless python3 unzip curl git \
    && rm -rf /var/lib/apt/lists/*

# Android SDK command-line tools (minimum needed for Gradle builds).
ENV ANDROID_HOME=/opt/android-sdk
RUN mkdir -p $ANDROID_HOME/cmdline-tools \
    && curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/cmdtools.zip \
    && unzip -q /tmp/cmdtools.zip -d $ANDROID_HOME/cmdline-tools \
    && mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest \
    && yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses > /dev/null \
    && $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0" \
    && rm /tmp/cmdtools.zip

WORKDIR /app
COPY worker/package.json ./worker/package.json
RUN cd worker && npm install --omit=dev
COPY worker/src ./worker/src
COPY scripts ./scripts

# Never run as root.
USER node
CMD ["node", "worker/src/index.mjs"]
