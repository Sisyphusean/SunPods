package com.peyi.sonypodsbattery

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class UpdatesTest {
    @Test fun comparesVersions() {
        assertTrue(Updates.isNewer("2.28.1", "2.28.0"))
        assertTrue(Updates.isNewer("2.30.0", "2.28.9"))
        assertTrue(Updates.isNewer("3.0", "2.99.99"))
        assertFalse(Updates.isNewer("2.28.0", "2.28.0"))
        assertFalse(Updates.isNewer("2.27.9", "2.28.0"))
        assertFalse(Updates.isNewer("2.28.0-beta", "2.28.0"))
    }

    @Test fun comparesSemVerPrereleases() {
        assertTrue(Updates.isNewer("3.8.0-beta.2", "3.8.0-beta.1"))
        assertTrue(Updates.isNewer("3.8.0-beta.10", "3.8.0-beta.2"))
        assertTrue(Updates.isNewer("3.8.0", "3.8.0-beta.9"))
        assertFalse(Updates.isNewer("3.8.0-beta.1", "3.8.0"))
        assertTrue(Updates.isNewer("3.8.0-beta.1", "3.7.1"))
        assertFalse(Updates.isNewer("3.7.1", "3.8.0-beta.1"))
        assertFalse(Updates.isNewer("3.8.0-beta.1", "3.8.0-beta.1"))
        assertTrue(Updates.isNewer("3.8.0-rc.1", "3.8.0-beta.9"))
        assertTrue(Updates.isNewer("3.8.0-beta.1", "3.8.0-beta"))
        assertTrue(Updates.isNewer("3.8.1+build.1", "3.8.0"))
        assertFalse(Updates.isNewer("3.8.0+build.2", "3.8.0+build.1"))
    }

    @Test fun parseStableIgnoresDraftsPrereleasesAndBetaApk() {
        val draftJson = """
            {
              "tag_name": "v3.8.0",
              "draft": true,
              "prerelease": false,
              "assets": [
                {
                  "name": "SunPods-v3.8.0.apk",
                  "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0/SunPods-v3.8.0.apk",
                  "size": 1000
                }
              ]
            }
        """.trimIndent()
        assertNull(Updates.parseStableReleaseFromJson(draftJson))

        val prereleaseJson = """
            {
              "tag_name": "v3.8.0-beta.1",
              "draft": false,
              "prerelease": true,
              "assets": [
                {
                  "name": "SunPods-Beta-v3.8.0-beta.1.apk",
                  "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.1/SunPods-Beta-v3.8.0-beta.1.apk",
                  "size": 1000
                }
              ]
            }
        """.trimIndent()
        assertNull(Updates.parseStableReleaseFromJson(prereleaseJson))

        val mixedAssetsJson = """
            {
              "tag_name": "v3.8.0",
              "html_url": "https://github.com/Sisyphusean/SunPods/releases/tag/v3.8.0",
              "body": "Stable release notes.",
              "draft": false,
              "prerelease": false,
              "assets": [
                {
                  "name": "SunPods-Beta-v3.8.0.apk",
                  "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0/SunPods-Beta-v3.8.0.apk",
                  "size": 1111
                },
                {
                  "name": "SunPods-Notifications-v3.8.0.apk",
                  "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0/SunPods-Notifications-v3.8.0.apk",
                  "size": 2222
                },
                {
                  "name": "SunPods-v3.8.0.apk",
                  "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0/SunPods-v3.8.0.apk",
                  "size": 3333
                }
              ]
            }
        """.trimIndent()
        val stable = Updates.parseStableReleaseFromJson(mixedAssetsJson)
        assertNotNull(stable)
        assertEquals("3.8.0", stable?.version)
        assertEquals("https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0/SunPods-v3.8.0.apk", stable?.apk)
        assertEquals("https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0/SunPods-Notifications-v3.8.0.apk", stable?.helperApk)
        assertEquals(3333L, stable?.size)

        val onlyBetaApkJson = """
            {
              "tag_name": "v3.8.0",
              "draft": false,
              "prerelease": false,
              "assets": [
                {
                  "name": "SunPods-Beta-v3.8.0.apk",
                  "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0/SunPods-Beta-v3.8.0.apk",
                  "size": 1111
                }
              ]
            }
        """.trimIndent()
        val onlyBeta = Updates.parseStableReleaseFromJson(onlyBetaApkJson)
        assertNotNull(onlyBeta)
        assertNull(onlyBeta?.apk)
    }

    @Test fun parseBetaSelectsNewestNonDraftWithBetaApk() {
        val json = """
            [
              {
                "tag_name": "v3.8.0-beta.3",
                "draft": true,
                "prerelease": true,
                "assets": [
                  {
                    "name": "SunPods-Beta-v3.8.0-beta.3.apk",
                    "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.3/SunPods-Beta-v3.8.0-beta.3.apk",
                    "size": 9999
                  }
                ]
              },
              {
                "tag_name": "v3.7.2",
                "draft": false,
                "prerelease": false,
                "assets": [
                  {
                    "name": "SunPods-v3.7.2.apk",
                    "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.7.2/SunPods-v3.7.2.apk",
                    "size": 5000
                  }
                ]
              },
              {
                "tag_name": "v3.8.0-beta.2",
                "html_url": "https://github.com/Sisyphusean/SunPods/releases/tag/v3.8.0-beta.2",
                "body": "Beta 2 notes.",
                "draft": false,
                "prerelease": true,
                "assets": [
                  {
                    "name": "SunPods-Beta-v3.8.0-beta.2.apk",
                    "browser_download_url": "https://example.com/spoofed/SunPods-Beta-v3.8.0-beta.2.apk",
                    "size": 4000
                  }
                ]
              },
              {
                "tag_name": "v3.8.0-beta.1",
                "html_url": "https://github.com/Sisyphusean/SunPods/releases/tag/v3.8.0-beta.1",
                "body": "Beta 1 notes.",
                "draft": false,
                "prerelease": true,
                "assets": [
                  {
                    "name": "SunPods-Notifications-v3.8.0-beta.1.apk",
                    "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.1/SunPods-Notifications-v3.8.0-beta.1.apk",
                    "size": 1200
                  },
                  {
                    "name": "SunPods-Beta-v3.8.0-beta.1.apk",
                    "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.1/SunPods-Beta-v3.8.0-beta.1.apk",
                    "size": 4500
                  }
                ]
              }
            ]
        """.trimIndent()
        val beta = Updates.parseBetaReleaseFromJson(json)
        assertNotNull(beta)
        assertEquals("3.8.0-beta.1", beta?.version)
        assertEquals("https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.1/SunPods-Beta-v3.8.0-beta.1.apk", beta?.apk)
        assertEquals("https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.1/SunPods-Notifications-v3.8.0-beta.1.apk", beta?.helperApk)
        assertEquals(4500L, beta?.size)
        assertEquals("Beta 1 notes.", beta?.notes)
    }

    @Test fun parseBetaPicksHighestSemVerAcrossArrayOrder() {
        val json = """
            [
              {
                "tag_name": "v3.8.0-beta.1",
                "draft": false,
                "prerelease": true,
                "assets": [
                  {
                    "name": "SunPods-Beta-v3.8.0-beta.1.apk",
                    "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.1/SunPods-Beta-v3.8.0-beta.1.apk",
                    "size": 4500
                  }
                ]
              },
              {
                "tag_name": "v3.8.0-beta.2",
                "draft": false,
                "prerelease": true,
                "assets": [
                  {
                    "name": "SunPods-Beta-v3.8.0-beta.2.apk",
                    "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.2/SunPods-Beta-v3.8.0-beta.2.apk",
                    "size": 4600
                  }
                ]
              }
            ]
        """.trimIndent()
        val beta = Updates.parseBetaReleaseFromJson(json)
        assertEquals("3.8.0-beta.2", beta?.version)
    }

    @Test fun headlineSkipsBetaBlockquoteBanner() {
        val notes = """
            > **Beta pre-release:** This is an early test build.

            First public beta of SunPods 3.8.0, bringing three new 3D models.
        """.trimIndent()
        assertEquals("First public beta of SunPods 3.8.0, bringing three new 3D models.", Updates.headline(notes))
    }

    @Test fun parseBetaFallsBackToRepoReleasesWhenHtmlUrlIsSpoofed() {
        val json = """
            [
              {
                "tag_name": "v3.8.0-beta.1",
                "html_url": "https://evil.example/phish",
                "draft": false,
                "prerelease": true,
                "assets": [
                  {
                    "name": "SunPods-Beta-v3.8.0-beta.1.apk",
                    "browser_download_url": "https://github.com/Sisyphusean/SunPods/releases/download/v3.8.0-beta.1/SunPods-Beta-v3.8.0-beta.1.apk",
                    "size": 4500
                  }
                ]
              }
            ]
        """.trimIndent()
        val beta = Updates.parseBetaReleaseFromJson(json)
        assertEquals(Updates.RELEASES_PAGE, beta?.url)
    }
}
