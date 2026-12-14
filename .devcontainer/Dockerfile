# Squirrel Tracks Development Container
# Based on Ruby 3.3.0 (for the static server) with Node.js and the dev tools

FROM ruby:3.3.0-slim

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    git \
    curl \
    wget \
    vim \
    nodejs \
    npm \
    yarn \
    pkg-config \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Bundler
RUN gem install bundler

# Create app directory
WORKDIR /workspaces/squirrel_tracks

# Set up shell environment
RUN echo 'export PS1="\[\033[01;32m\]dev\[\033[00m\]:\[\033[01;34m\]\w\[\033[00m\]\$ "' >> ~/.bashrc

# Create directories
RUN mkdir -p /workspaces/squirrel_tracks/web-frontend

# Default to bash
CMD ["/bin/bash"]
