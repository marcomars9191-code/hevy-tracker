package com.hevytracker;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AppVersionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void testGetLatestVersionEndpoint() throws Exception {
        mockMvc.perform(get("/api/app/version"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.versionCode").isNumber())
                .andExpect(jsonPath("$.versionName").isString())
                .andExpect(jsonPath("$.releaseNotes").isString())
                .andExpect(jsonPath("$.downloadUrl").isString())
                .andExpect(jsonPath("$.forceUpdate").isBoolean());
    }

    @Test
    void testHealthEndpoint() throws Exception {
        mockMvc.perform(get("/api/app/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }
}
