# Builds a development environment like the one in the Codespace, which uses a ready-made image instead of this file.
FROM mcr.microsoft.com/devcontainers/javascript-node:0-18-bullseye

# setup the location of the Scratch code
WORKDIR /usr/app
RUN chown node:node /usr/app

# switch to the Scratch developer user account
USER node

# get the base Scratch code, in the versions that the patches folder was made for
RUN git init scratch-vm && cd scratch-vm && \
    git remote add origin https://github.com/LLK/scratch-vm.git && \
    git fetch --depth=1 origin 0791d960492fa01760fbbc01466c29984cedd559 && \
    git checkout FETCH_HEAD
RUN git init scratch-gui && cd scratch-gui && \
    git remote add origin https://github.com/LLK/scratch-gui.git && \
    git fetch --depth=1 origin bd9d1c14e9a679040f83307a144dd9c274d6e0f2 && \
    git checkout FETCH_HEAD

# build Scratch vm
WORKDIR /usr/app/scratch-vm
RUN npm install
RUN npm ln

# build Scratch gui
WORKDIR /usr/app/scratch-gui
RUN npm install
RUN npm ln scratch-vm

# location of the Scratch source code
ENV SCRATCH_SRC_HOME=/usr/app
