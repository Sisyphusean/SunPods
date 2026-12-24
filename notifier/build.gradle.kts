import java.util.Properties

val signingPropertiesFile = rootProject.file("signing.properties")
val signingProperties = Properties().apply {
    if (signingPropertiesFile.isFile) {
        signingPropertiesFile.inputStream().use(::load)
    }
}
val hasLocalSigning = signingPropertiesFile.isFile

// Keep helper version synced with :app so both APKs always match in every release.
val appGradleText = rootProject.file("app/build.gradle.kts").readText()
val syncedVersionCode = Regex("""versionCode\s*=\s*(\d+)""").find(appGradleText)?.groupValues?.get(1)?.toInt() ?: 1
val syncedVersionName = Regex("""versionName\s*=\s*"([^"]+)"""").find(appGradleText)?.groupValues?.get(1) ?: "1.0.0"

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.peyi.sonypodsbattery.notifier"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.peyi.sonypodsbattery.notifier"
        minSdk = 29
        targetSdk = 35
        versionCode = syncedVersionCode
        versionName = syncedVersionName
    }

    signingConfigs {
        if (hasLocalSigning) {
            create("localStable") {
                storeFile = rootProject.file(signingProperties.getProperty("storeFile"))
                storePassword = signingProperties.getProperty("storePassword")
                keyAlias = signingProperties.getProperty("keyAlias")
                keyPassword = signingProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            if (hasLocalSigning) {
                signingConfig = signingConfigs.getByName("localStable")
            }
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            if (hasLocalSigning) {
                signingConfig = signingConfigs.getByName("localStable")
            }
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
