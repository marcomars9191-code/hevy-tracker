package com.hevytracker.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "app.version")
public class AppVersionProperties {
    private int code = 1;
    private String name = "1.0.0";
    private String releaseNotes = "常规功能优化与体验提升";
    private String downloadUrl = "";
    private boolean forceUpdate = false;
}
