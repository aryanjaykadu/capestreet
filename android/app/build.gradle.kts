plugins { id("com.android.application") }

android {
    namespace = "app.capestreet"
    compileSdk = 37
    defaultConfig {
        applicationId = "app.capestreet"
        minSdk = 29
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
        // The app opens the live site, so a push to main updates it without a store release.
        buildConfigField("String", "HOME", "\"https://capestreet.vercel.app\"")
    }
    buildFeatures { buildConfig = true }
    lint { textReport = true; checkDependencies = false }
    buildTypes {
        release { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt")) }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}

dependencies {
    implementation("androidx.activity:activity:1.13.0")
    implementation("androidx.core:core:1.18.0")
    implementation("androidx.webkit:webkit:1.14.0")
}

// A helper the activity library pulls in. Pinned so everything resolves to one version.
configurations.all { resolutionStrategy.force("androidx.collection:collection-jvm:1.6.0", "androidx.collection:collection:1.6.0", "androidx.compose.runtime:runtime-annotation-android:1.13.1", "androidx.compose.runtime:runtime-annotation:1.13.1") }
