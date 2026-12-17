package com.hevytracker.controller;

import com.hevytracker.config.AppVersionProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/app")
@RequiredArgsConstructor
public class AppVersionController {

    private final AppVersionProperties versionProperties;

    @GetMapping("/version")
    public Map<String, Object> getLatestVersion() {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("versionCode", versionProperties.getCode());
        resp.put("versionName", versionProperties.getName());
        resp.put("releaseNotes", versionProperties.getReleaseNotes());
        resp.put("downloadUrl", versionProperties.getDownloadUrl());
        resp.put("forceUpdate", versionProperties.isForceUpdate());
        return resp;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "versionName", versionProperties.getName(),
                "versionCode", versionProperties.getCode()
        );
    }
}
