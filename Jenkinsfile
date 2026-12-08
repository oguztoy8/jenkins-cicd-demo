pipeline {
    agent any

    options {
        skipDefaultCheckout(true)
    }

    environment {
        IMAGE_NAME = 'jenkins-cicd-demo'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh 'ls -la'
            }
        }

        stage('Build') {
            steps {
                sh 'docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} .'
                sh 'docker images ${IMAGE_NAME}'
            }
        }

        stage('Test') {
            steps {
                sh 'docker build -f Dockerfile.test -t ${IMAGE_NAME}-test:${BUILD_NUMBER} .'
                sh 'docker run --rm ${IMAGE_NAME}-test:${BUILD_NUMBER}'
            }
        }

        stage('Deploy') {
            steps {
                sh 'docker rm -f jenkins-demo-app || true'
                sh '''
                    docker run -d \
                      --name jenkins-demo-app \
                      -p 3001:3000 \
                      --restart unless-stopped \
                      ${IMAGE_NAME}:${BUILD_NUMBER}
                '''
                sh 'sleep 5'
                sh '''
                    docker exec jenkins-demo-app \
                      node -e "fetch('http://127.0.0.1:3000/health').then(r => r.json()).then(d => { console.log(d); if (d.status !== 'UP') process.exit(1); }).catch(() => process.exit(1))"
                '''
            }
        }
    }

    post {
        success { echo 'PIPELINE SUCCESS' }
        failure { echo 'PIPELINE FAILED: Console Output loglarini kontrol edin.' }
    }
}
